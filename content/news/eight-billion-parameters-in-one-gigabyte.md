+++
title = "Eight Billion Parameters in One Gigabyte"
description = "We're validating sub-2-bit LLM inference for macOS Islands. An 8B model fits in 1.1 GB on disk, uses about 2.4 GB at runtime, and measured 66 tokens/sec on one MacBook M4 through the integrated Island code path."
date = 2026-05-09

[extra]
category = "Technical"
author = "Raffael Schneider"
image = "/og/eight-billion-parameters-in-one-gigabyte.png"
scene = "compute"
+++

The compression curve hit something interesting this spring. PrismML's [Bonsai-8B](https://huggingface.co/collections/prism-ml/bonsai) — a Q1_0-quantized derivative of Qwen3-8B — packs 8.19 billion parameters into **1.07 GiB on disk** and roughly 2.4 GB at runtime. That's ~1.125 bits per weight. For comparison, Q4_K_M (the GGUF quant most LLM tooling defaults to) is ~4.5 bits/weight; fp16 is 16. Going from Q4 to Q1_0 means a model that needed a 5-7 GB working set now needs ~2.4 GB.

We can fit that in an attested macOS Island's hardened-process budget on every M-series Mac.

This is more than a standalone CLI spike. We measured it end-to-end on one Apple M4 through the integrated Mac Island code path: **66.3 tokens/sec** of generation, within ±5% of the spike's `llama-cli` baseline of 63.5 tok/s. This is a single-device engineering measurement, not a network-wide performance guarantee. The Q1_0 Metal kernels (`kernel_mul_mv_q1_0_f32`, `kernel_mul_mm_q1_0_f32`) carry the load.

We're not flipping the workload's `approved` flag yet — there are gates left, and we'll cover them below. But the rails are built.

## Why this matters for Archipelag.io

We've been clear that [our Tier-1 confidential inference path](/news/the-math-says-we-cannot-read-your-prompt/) runs on Apple Silicon hardened processes, gated by Secure Enclave attestation. That story has always had a model-size ceiling: an attested macOS process gets a constrained working-set budget, and most useful 7B/8B models in fp16 or even Q4 push past it on 8 GB and 16 GB Macs.

Sub-2-bit quants change the shape of what's feasible inside the Tier-1 box:

- **More capable models on the same hardware.** Q1_0 lets an 8B model run where Q4 only fit a 3B. The intelligence-per-watt ratio of an attested Mac Island goes up without any hardware change.
- **More devices in the eligible pool.** A 5 GB Q4 model excludes the 8 GB MacBook Air; a 1.1 GB Q1_0 model includes it. Larger eligible pool = lower placement latency and better fit-scoring.
- **Cheaper cold starts.** First-job model download time scales with file size. A Q4 8B model is ~4.5 GB; Q1_0 is ~1.1 GB. On a typical home connection, that's the difference between a multi-minute initial download and one that finishes while the consumer is still typing the prompt.

None of this matters if the quality collapses. It doesn't collapse — but it does cost. On PrismML's own evaluation Bonsai-8B averages 70.5 across their six headline benchmarks against 79.3 for the fp16 Qwen3-8B it is built from, holding up best on arithmetic and instruction-following (GSM8K 88.0 vs 93.0, IFEval 79.8 vs 81.5) and giving up the most on broad knowledge (MMLU-Redux 65.7 vs 83.0). That is a real gap, not a rounding error, and we treat it as one in the gates section below. The interesting claim was never that Q1_0 is free — it's that a 14× smaller model retaining roughly four-fifths of the original's benchmark average is a trade some workloads should be allowed to make.

## How quantization-format support is wired

Until last week, our Mac Island had one inference runtime: stock llama.cpp via [LLM.swift](https://github.com/eastriverlee/LLM.swift). Adding Q1_0 meant adding *a second runtime fork* — PrismML's llama.cpp, which ships the Q1_0 dequantization kernels stock llama.cpp doesn't. We did this in three phases.

**Phase 1 — data plumbing.** A new `quantization_format` field on the `Job` schema, a new `supported_quantization_formats` field on host capabilities, and a coordinator-side filter that won't dispatch a Q1_0 workload to an Island that can't run it. Phase 1 was *defense in depth*: the Island advertised `["gguf"]` only, and a Q1_0 dispatch would've been refused upstream.

**Phase 2 — actual runtime linkage.** This is where it got interesting.

PrismML's fork is Apache 2.0, builds cleanly to a Metal-enabled xcframework via a slim macOS-only adaptation of upstream's `build-xcframework.sh`, and we vendored it as `Vendor/Bonsai.xcframework` (gitignored — a build script reproduces it from a pinned PrismML commit). Modulo a one-character framework rename (we called ours `BonsaiLlama` so it didn't collide with LLM.swift's framework, also called `llama`), this should have just worked.

It didn't.

What we found: both frameworks export the same ~2,115 C symbols. `llama_model_load_from_file`, `gguf_init_from_file`, `ggml_compute_forward` — all of it. They're forks of the same project. The Swift module rename solved the *Clang compile-time* enum-redefinition error (PrismML's fork extends `ggml_type` with new cases for Q1_0 and Q2_0; stock llama.cpp doesn't), and we further hid PrismML's headers behind `@_implementationOnly import` so they wouldn't leak into our agent's compilation unit.

The dynamic linker doesn't care about any of that. At runtime, dyld's flat-namespace lookup picks one definition per symbol. On our build, LLM.swift's stock-llama.cpp consistently won the race, and *every* Q1_0 dispatch silently routed through stock llama.cpp's loader, which doesn't recognize PrismML's Q1_0 type identifier. The smoke test produced this:

```
gguf_init_from_file_impl: tensor 'output.weight' has invalid ggml type 41 (NONE)
gguf_init_from_file_impl: failed to read tensor info
llama_model_load_from_file_impl: failed to load model
```

That's stock llama.cpp's loader processing a file that PrismML's loader was supposed to handle. Type 41 is what PrismML calls Q1_0. Stock llama.cpp says "NONE" because the slot is empty in its enum.

We caught this because we kept testing. The smoke test "passed" once on a fresh build — that was build-cache happenstance — and after a clean rebuild, it failed 10/10 in a row with the type-41 error. Production was deterministically broken.

The fix turned out to be conceptually clean. PrismML's fork is a *strict superset* of stock llama.cpp — it loads stock GGUFs (Q4_K_M, Q5, Q8, fp16) just fine, plus Q1_0 and Q2_0. So we don't need both libraries. We dropped LLM.swift entirely, rewrote our `gguf` execution path to go through `BonsaiLLM` (our thin Swift wrapper around PrismML's C API), and now `island-mac`'s `otool -L` shows exactly one llama.cpp framework. The symbol collision is gone because the colliding library is gone.

The regression test was important: a stock GGUF (TinyLlama-1.1B Q4_K_M) still loads and produces coherent output through the new path, at 76 tok/s on M4. Q4 didn't get any slower; Q1_0 got correct.

**Phase 3 — measurement.** A bench harness that exercises `BonsaiLLM` directly on a real Bonsai-8B-Q1_0 GGUF, gated behind an environment variable so it doesn't run in CI but does run in any developer's local checkout with the model on disk. The single-shot M4 number is **66.3 tok/s** steady-state generation, with TTFT of ~0.18s for a short prompt (dominated by one-time Metal pipeline compilation). Real Bonsai output, asked "The capital of France is":

> *"Paris, which is also the capital of the Île-de-France region."*

Coherent, stays on topic, doesn't hallucinate. From an 8B model in 1.1 GB on disk.

## What still gates `approved: true`

Throughput on the host classes we don't have. We've measured M4. M1, M2, M3 are unmeasured; the bench harness is set up to populate them as we get hands on the hardware. Until then, the coordinator's placement scoring treats Apple Silicon capability as a boolean ("can run Q1_0: yes/no") rather than the per-(host_class, format) throughput ranking we want.

Quality eval. PrismML publishes MMLU-Redux, MuSR, GSM8K, HumanEval+, IFEval and BFCLv3 for Bonsai-8B — deliberately not HellaSwag or ARC, which their whitepaper excludes as pretraining-saturated. Against the fp16 Qwen3-8B this model is built from, measured under their own harness, Bonsai scores **65.7 on MMLU-Redux versus 83.0** — a 17-point gap, and nowhere near the 5% we said we'd require before calling a variant `quality_tier: standard`. So it doesn't get `standard`, and the Cargo Registry page will say why. That is the honest price of 14× compression, and pretending otherwise would make the quality tiers worthless for everything else in the catalog.

A Metal pipeline-compile race we tracked down in the mobile agent. Single-shot generation works; running multiple generations within one process — even with proper KV-cache reset between calls — can SIGSEGV during late Metal pipeline compilation if the warmup prompt did not trigger every kernel real Jobs will need. This must be resolved before sustained Bonsai traffic.

License notice bundling. PrismML's NOTICE/LICENSE and llama.cpp's LICENSE need to travel inside the Mac Island binary's `LICENSES/` directory. Apache 2.0 / MIT both require it. Mechanical, just hasn't been done yet.

These gates are the difference between "we built it" and "we operate it." The rails are built.

## Why we're not stopping at 8B

Bonsai is one of three Q1_0/i2_s ternary model lineages we've evaluated. Microsoft's [BitNet b1.58 2B](https://huggingface.co/microsoft/bitnet-b1.58-2B-4T) works perfectly upstream and runs at 49 tok/s on M4 — small but coherent. The 7B and 8B BitNet variants have known issues in the upstream HF1BitLLM port that we hit during the spike (the Llama-3 and Falcon3 derivatives produce gibberish; tracked at [microsoft/BitNet#12](https://github.com/microsoft/BitNet/issues/12) and elsewhere). Bonsai-8B was the model that worked end-to-end and pushed the size/quality tradeoff into the range we needed.

Beyond Bonsai-8B, the [PrismML collection](https://huggingface.co/collections/prism-ml/bonsai) ships 1.7B and 4B Q1_0 variants we haven't yet benched. The 4B is a likely good fit for older M1/M2 hardware where 8B runtime memory is tight; the 1.7B fits everything down to A17 Pro iPhones if the dispatch-payload story extends to mobile (it doesn't yet, but the architecture supports it).

There is also a browser research path. Q1_0 in the browser could let an opted-in tab become a constrained Island, but that depends on browser-runtime support or a custom WGSL kernel and is not currently available.

The shape of the bet is: ultra-low-bit quants make the on-device confidential inference story bigger, not smaller. We started with Apple Silicon because the Secure Enclave gives us hardware-bound key material for Tier-1. We're building toward "every Mac you own is a confidential inference endpoint, capable of running 8B-class models on the hardware you already paid for, with cryptographic attestation that the operator (us) can't read your prompts."

This is one piece of that. More to come.

---

*Correction, August 15, 2026: this post twice said PrismML had published MMLU, HellaSwag, ARC and GSM8K numbers for Bonsai-8B. They publish MMLU-Redux, MuSR, GSM8K, HumanEval+, IFEval and BFCLv3 — not HellaSwag or ARC, which their whitepaper deliberately excludes as pretraining-saturated. It also described those results as "within a few percentage points" of fp16; the actual gap is 70.5 versus 79.3 on their six-benchmark average, and 65.7 versus 83.0 on MMLU-Redux. Both passages have been rewritten to report the measured figures, and the quality-eval gate now states the conclusion those figures force rather than describing the evaluation as pending.*
