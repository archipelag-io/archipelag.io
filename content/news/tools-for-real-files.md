+++
title = "33 Tools, Signed, and Big Enough for Real Files"
description = "Archipelag.io now runs 33 tools for images, audio, video, documents and code. Every tool image is signed and checked before it runs, inputs can carry files of about 4.5 MB, and you can try each tool in the browser."
date = 2026-12-14

[extra]
category = "Product"
author = "Raffael Schneider"
image = "/og/tools-for-real-files.png"
scene = "security"
+++

Last week, six tools went live on Archipelag.io. Can it handle your actual files yet: a phone video, a podcast, a stack of PDFs? Mostly, yes. There are now 33 tools, they take files of about 4.5 MB, and every one runs only as the exact image we signed.

## 33 tools

The new tools join the six from last week:

- **Audio:** convert between formats, merge clips, split by silence or timestamps, normalise loudness, remove background noise.
- **Video:** cut a clip, compress, change codec or resolution (H.264, H.265, VP9, AV1), take thumbnails, burn in subtitles, make a GIF.
- **Images:** blur faces, crop to the interesting part, compare two images, read and strip EXIF, add a watermark, make barcodes and QR codes (and read them), a sepia tint.
- **Documents:** read text from images (OCR, English), pull text, tables and images out of PDFs, merge and split PDFs, read Word files and spreadsheets, turn HTML or Markdown into PDF.
- **Code:** format Python, JavaScript, TypeScript, SQL, JSON, CSS and more, and shrink SVGs.

Each one is a Cargo: you send it input, an Island runs it, and you get the result back, usually in a few seconds. On the server Island, burning subtitles into a 20-second 720p video takes about 14 seconds, and removing the noise from a 4-minute MP3 about the same.

## We tested them before switching them on

These tools were written well before they ran anywhere. Before turning them on, we ran each one the way an Island runs it, with the input its documentation describes. Of the 29 tools we checked, 7 worked exactly as documented. The rest read different field names than their documentation, returned other names, or did not start at all. One returned MP3 when you asked for FLAC. One described itself as AI colourisation and was a fixed sepia filter; it is now called Sepia Tint.

We fixed the code where the documentation was right, and the documentation where the code was. Old field names keep working. Every tool then ran a real Job on a production Island before we switched it on.

Two stay off for now. **PDF Sign** works, but signing needs your private key in the Job, and Islands are run by other people; it waits for encrypted Jobs on attested Islands. **Screenshot** has to fetch web pages, and tools run without network on purpose.

## Signed, and checked every time

Tools are programs, so an Island has to be sure it runs the program we published and nothing else. Every tool image is now signed when it is built, and the network records the exact image (its digest) for each tool. Before running a tool, the Island checks both: the signature must be ours and the image must be the one recorded. If either check fails, the tool does not run.

The rest of the box is unchanged: no network, no privileges, a read-only filesystem, and only the memory the tool asks for.

## Real files

A Job's input used to be capped at 256 KB, enough for a small image and little else. Tools now take inputs up to 6 MB, so files of about 4.5 MB (files travel as base64, which adds a third). Results can be larger than that, up to 32 MB.

Writing a large input into a container used to stall on the Island, so these Jobs go only to Islands on 0.12.0 or later. If none is online, the Job waits in the queue rather than failing on an Island that cannot take it. Model Cargos keep the 256 KB limit.

## Try one in the browser

Every tool's page in the app now has a **Try it** panel. It has an example input ready, and you can pick your own file (image, audio, video, PDF, Word or Excel). Results show up as an image, a player, a table or a PDF download. Open [Video Subtitle](https://app.archipelag.io/cargo/video-subtitle) or any other tool, sign in, and run it.

## Try it

- **Read the docs:** the new [Tools section](https://docs.archipelag.io/tools/) explains how tools work, with curl, Python and JavaScript examples, and lists every tool's inputs and outputs.
- **Use them from code:** create an API key under [Settings](https://app.archipelag.io/settings) and `pip install archipelag` or `npm install @archipelag/sdk`.
- **Run them on your Island:** update to 0.12.0 and install Docker. New here? [Run an Island](/news/run-an-island/) walks you through it.
- **Browse the catalog:** all tools are on the [catalog page](/cargo/?format=containers).
