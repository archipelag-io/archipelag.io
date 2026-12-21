+++
title = "Every Model on One Page"
description = "The full Cargo catalog now has a page on archipelag.io: 159 models you can search, filter by memory and open one by one. Plus twelve new models, Gemma 4 among them, image generation on the GPU, and a login of its own for every Island."
date = 2026-12-10

[extra]
category = "Product"
author = "Raffael Schneider"
image = "/og/every-model-on-one-page.png"
scene = "catalog"
+++

Which models can I use on Archipelag.io, and which can my machine run? Until now the honest answer was "sign in and look around". Now it is one page: [archipelag.io/cargo](/cargo/).

It lists all 159 Cargos in the catalog, and it is the biggest of several changes from the past week. Here they are.

## The model page

Every Cargo the network offers is on the page, the same list the Coordinator serves, refreshed every day.

- **Search** by name, or press `/` and start typing.
- **Filter** by use case (language models, image, audio, vision, text, utilities) and by format (GGUF, containers, ONNX, WASM and others).
- **"Fits in"** shows only the Cargos that run in a given amount of memory: pick 8 GB and you see what an 8 GB laptop can host. Useful whether you want to call a model or run it on your own Island.
- **Sort** by size or by date. "Newest first" puts this month's additions on top, marked "New".
- **Open any row** to see what it needs, what a Job costs in credits, and a ready-to-paste API example. "Try it in the app" takes you straight to it.

Every view has its own link, so you can share one. [All language models that fit in 8 GB, smallest first](/cargo/?use=llm&fits=8192&sort=small), for example, or [a single model](/cargo/#gguf-gemma-4-12b). The page is under **Models** in the top menu.

## Twelve new models

The catalog gained twelve models released this year:

- **Gemma 4**: E2B, E4B, 12B, 26B-A4B and 31B
- **Granite 4.2**: 3B, 8B and 30B
- **GLM-4.7-Flash**
- **Nanbeige4.3-33B**
- **Qwen3.8-27B**
- **Nemotron 3.5 Lightning**

New model families often need a newer llama.cpp than older Islands carry, and a model that fails to load costs the Island Karma. So Islands now tell the Coordinator which llama.cpp they bundle, and each new Cargo states which one it needs. The first ten above need Island 0.8.0 or later. Qwen3.8 and Nemotron 3.5 need 0.9.0. An older Island is simply not sent them. It never fails those Jobs, and it keeps running everything else.

We tested the new models on a real Island before publishing them: multi-turn chat, tool calls, reasoning, stop sequences and JSON output. Each model file is pinned to the SHA-256 that Hugging Face publishes for it, and the Island refuses a download that doesn't match.

## Islands that don't run out of memory

An Island reserves memory for a model's whole context window when it loads the model. Eight Cargos listed a window far larger than the memory they said they needed. Qwen3-8B, for example, asked for 8 GB but had a 131K-token window that needs about 11 GB. Islands that took those Jobs ran out of memory and lost Karma for it. Those Cargos now use windows that fit: 32K tokens for the large Gemma 3, Qwen3.5, GLM-4 and Mistral Small models, 16K for Llama 3.1 8B and 8K for Qwen3-8B.

## Image generation is back

Last week we switched image generation off, because the runtime could not run the image Cargos in the catalog. It is back, on the GPU: Stable Diffusion 1.5 runs with Metal on Apple Silicon in about a minute per image, against eight on the CPU. There is also a Linux build for NVIDIA cards (RTX 30 series or newer), and the installer picks it when it finds one. Islands offer image Jobs only when they can actually run them.

## A login of its own for every Island

Every Island now connects to the network with its own login, and that login only reaches that Island's own Jobs. No Island can read another's Jobs or speak in its name. If your Island was already set up before this change, it prints an 8-character code once. Enter it at [app.archipelag.io/pair](https://app.archipelag.io/pair) to confirm the Island is yours, and Jobs resume.

## Smaller fixes

- Islands without Docker no longer offer container Cargos they could only fail.
- Model preloading respects your settings. It downloads one model at a time and never evicts a model you already have.
- The update check works: the Island tells you once, with the command to run, when a newer version is out.
- The logs are quieter, with no more hourly lines about routine login renewals.
- Kimi K3 is off the list for now. Its weights are split across many files, and Islands download one file per model.

## Update your Island

The current version is **0.9.1**. To update, stop your Island and run the installer again:

```sh
curl -fsSL https://archipelag.io/install.sh | sh
```

On Windows: `irm https://archipelag.io/install.ps1 | iex`. Your config and pairing are kept. The [changelog](https://github.com/archipelag-io/island/blob/main/CHANGELOG.md) has every change since 0.6.2.

If you don't run an Island yet, [Run an Island in Ten Minutes](/news/run-an-island/) still covers it, and the [model page](/cargo/?fits=8192) shows what your machine could host.
