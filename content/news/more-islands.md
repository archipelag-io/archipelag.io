+++
title = "We Are Looking for More Islands"
description = "If you have a Mac, a Linux machine or a Windows PC that is often idle, it can answer prompts for other people. We tried the whole path as a new owner would, and fixed what got in the way."
date = 2026-12-20

[extra]
category = "Product"
author = "Raffael Schneider"
image = "/og/more-islands.png"
scene = "idle"
+++

Can an ordinary computer be useful to an AI network? Yes. Archipelag.io runs on Islands, computers that people lend to the network, and it needs more of them. This week we installed an Island on clean machines, paired it, waited for approval and ran its first Job, as a new owner would. Then we fixed what got in the way.

## What got better

**It starts on more Linux machines.** The regular Linux build needed a newer system than many people have, and did not start on Ubuntu 22.04 or Debian 12. Now it does.

**Small machines are no longer slow.** Every chat Job used four threads, even on a computer with two cores, and the threads got in each other's way. On our two-core test machine a short answer took two minutes. A similar one now takes under four seconds.

**Long answers finish.** A Job that took longer than a minute could be stopped while the Island was still writing. Jobs can now run for up to an hour.

**Work is shared.** Prompts that arrived together could all land on the same Island. Now they spread across the Islands that can run them, and faster ones get more.

**The first download is useful.** A new Island starts with Qwen3.5 0.8B, a 530 MB model that chat users can pick, so it is ready for a first Job.

## What you need

- **A computer that is often on:** a Mac, a Linux machine or a Windows PC. 8 GB of memory is enough for small models, and 16 GB covers many popular ones.
- **No graphics card.** Chat models also run on the processor. A chat Job uses at most four processor threads.
- **No Docker.** With Docker, your Island can also run our [tools for images, audio, video and documents](/news/tools-for-real-files/).

## What runs on your machine

Only Cargos we have approved. Model files are checked against their published fingerprint before they load. Tools come as signed containers that your Island verifies first, and they run without network access. You can stop the Island whenever you like.

## What to expect

The network is small, so your Island may be quiet at first. We approve every new Island by hand, which can take a while. Credits are virtual during this phase: they show what your Island contributed and have no cash value. What your Island does build from the first day is [Karma](https://docs.archipelag.io/reference/karma/), the record of how reliable it is.

## Start now

On macOS and Linux:

```sh
curl -fsSL https://archipelag.io/install.sh | sh
```

Open a new terminal, then start it:

```sh
island --agent --config ~/.island/config.toml
```

The Island prints a code. Enter it at [app.archipelag.io/pair](https://app.archipelag.io/pair), and leave the Island running while you wait for approval. The [guide for Island owners](https://docs.archipelag.io/getting-started/for-hosts/) covers Windows and running it in the background.

Already have an Island? Run the install command again to get the latest version, then restart it. The [changelog](https://github.com/archipelag-io/island/blob/main/CHANGELOG.md) has the details.
