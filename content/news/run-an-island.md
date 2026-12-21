+++
title = "Run an Island in Ten Minutes"
description = "Island 0.6.2 makes joining the network simple: one install command, a verified download, a pairing code, and a clear answer about when Jobs start to arrive."
date = 2026-12-05

[extra]
category = "Product"
author = "Raffael Schneider"
image = "/og/run-an-island.png"
scene = "compute"
+++

If you have a Mac, a Linux machine or a Windows PC with some memory to spare, you can run an Island today and answer prompts for people nearby. Island 0.6.2 is out, and the path from install to first Job is now short and explained at every step.

## The four steps

**1. Install.** One command on macOS and Linux:

```sh
curl -fsSL https://archipelag.io/install.sh | sh
```

On Windows, in PowerShell: `irm https://archipelag.io/install.ps1 | iex`. The installer checks the download against the published SHA-256 checksums and refuses to install anything that does not match. It picks your region from your time zone, so the network can send you requests from nearby, and it writes a config file only you can read.

**2. Start it.**

```sh
island --agent --config ~/.island/config.toml
```

The Island connects to the network, tells you what it found on your machine, and starts fetching a few starter models that fit your memory.

**3. Pair it.** On first start the Island prints a six character code. Sign in at [app.archipelag.io/pair](https://app.archipelag.io/pair) and enter it within ten minutes. Your Island is now linked to your account.

**4. Wait for approval.** We approve new Islands by hand while the network is small. Your [Islands list](https://app.archipelag.io/settings) shows "Waiting for approval" until then, and the Island itself prints a line the moment it is approved. From then on it receives Jobs.

## What you need

Docker is optional. Chat models run directly through llama.cpp, so a laptop with 8 GB of memory can already answer with small models such as Gemma 3 1B or Qwen3.5 0.8B. More memory means bigger models: 16 GB covers the popular 4 to 8 billion parameter models. Docker only matters for Cargos that ship as containers; the installer tells you plainly whether it found it.

Image generation is switched off on Islands for now. The image runtime does not yet support how today's image models are packaged, and we would rather offer nothing than send you Jobs that cannot succeed.

## What you get

Every completed Job adds compute time to your Island, and every hour of reliable compute earns one point of [Karma](https://docs.archipelag.io/reference/karma/). Karma is how the network learns which Islands it can count on. During this test phase credits are virtual: they show what your Island would earn, with no cash value yet.

## Start now

Install the Island, pair it, and tell us how it went. If anything is unclear, the [guide for Island operators](https://docs.archipelag.io/getting-started/for-hosts/) walks through each step, and the [changelog](https://github.com/archipelag-io/island/blob/main/CHANGELOG.md) lists everything that changed in 0.6.1 and 0.6.2.
