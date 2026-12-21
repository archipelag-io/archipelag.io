+++
title = "Answers That Pick Up Where They Stopped"
description = "Chat answers can now be four times as long. One that still runs out of room continues from its last word, and reloading the page no longer loses it."
date = 2026-12-21

[extra]
category = "Product"
author = "Raffael Schneider"
image = "/og/pick-up-where-it-stopped.png"
scene = "code"
+++

What happens when an AI answer stops in the middle of a sentence? Until this week, you asked the model to go on, and it usually began by repeating itself. Now you press **Continue**, and the answer goes on with the very next word.

## Longer answers

An answer in the chat could be about 1,000 tokens long, roughly 750 words. Now it can be up to 4,096 tokens, depending on the model's memory for the conversation. Most answers fit, so they no longer stop halfway.

## Continue means continue

When an answer does reach the limit, the chat says so and shows a **Continue** button. The model gets its own unfinished answer back and writes on from the last character. You see one answer, not two that overlap.

This needs an Island, one of the computers that run the models, with version 0.14.0. On an older one, the model is asked in words to go on, as before.

## Reload without losing it

A reload, a closed laptop or a short loss of connection used to cut an answer off. Now the Island keeps writing. Open the chat again and the answer is there, or still arriving. This also works while the model is using a tool, such as the calculator.

## Fewer Jobs that hang

Sometimes an Island gets stuck, for example when a model download stalls. Such a Job could hold its place for up to an hour. Islands now report what they are doing and how long ago they last got further, so a Job that hangs before its first word ends early and says why. A download that receives nothing for 60 seconds fails, and the next Job starts it again.

## Try it

Open [the chat](https://app.archipelag.io/chat) and ask for something long, such as a story in ten chapters.

If you run an Island, please update it. Run the install command again, then restart the Island:

```sh
curl -fsSL https://archipelag.io/install.sh | sh
```

The [guide for Island owners](https://docs.archipelag.io/getting-started/for-hosts/) covers Windows, and the [changelog](https://github.com/archipelag-io/island/blob/main/CHANGELOG.md) has the details.
