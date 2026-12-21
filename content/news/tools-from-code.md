+++
title = "Run a Tool From Code in One Call"
description = "The Python and JavaScript SDKs 0.4.0 run any of the 33 tools in one call: send a file, get the result file back. API errors now all look the same, and the API reference is back at api.archipelag.io."
date = 2026-12-15

[extra]
category = "Product"
author = "Raffael Schneider"
image = "/og/tools-from-code.png"
scene = "code"
+++

Yesterday we switched on 33 tools for images, audio, video and documents. Using one from code still meant base64-encoding the file, submitting a Job, polling it and decoding the result yourself. Now it is one call.

## `tools.run` in both SDKs

Version 0.4.0 of the Python and JavaScript SDKs adds `client.tools.run`. You pass the tool's name, its options and your file. The SDK encodes the file, submits the Job, waits for it and hands you the result with its files already decoded.

```python
from archipelag import Client

client = Client(api_key="ak_...")
result = client.tools.run("resize", {"width": 320, "format": "webp"}, files="photo.jpg")
result.save("image", "thumb.webp")
```

```typescript
const result = await client.tools.run('resize', {
  input: { width: 320, format: 'webp' },
  files: readFileSync('photo.jpg'),
});
writeFileSync('thumb.webp', result.file('image').data);
```

- **The SDK knows where the file goes** for 21 of the tools, so you can pass the file alone. For the others, name the field: `files={"image_a": ..., "image_b": ...}`.
- **Files in the result are found for you,** even nested ones such as the three thumbnails from `video-thumbnail`. They come back as images, audio, video, PDF or ZIP, each with its type and file extension.
- **Too big is caught before upload.** A tool Job's input can be 6 MB, which fits files of about 4.5 MB. A larger one raises `InputTooLargeError` right away, before anything is sent.
- **In the browser too:** the JavaScript SDK takes a `File` from an upload field.

Update with `pip install -U archipelag` or `npm install @archipelag/sdk@latest`.

## One shape for every error

The API used to answer errors in ten different shapes, depending on the endpoint. Some sent a code, some a sentence, some both. Now every error looks like this:

```json
{"error": "not_found", "message": "Job not found"}
```

`error` is a short code your program can check. `message` is the sentence to show a person. Some errors add `details`: a failed validation lists each field and what is wrong with it. The OpenAI-compatible endpoints keep OpenAI's error format, so existing OpenAI clients keep working. Both SDKs read every format and give you `code`, `message` and `details` on the exception.

## The API reference is back

[api.archipelag.io](https://api.archipelag.io) showed an error page for a while. It is back, and it lists every endpoint, the Job and error shapes, and the new 6 MB limit for tools. It now updates by itself whenever we publish a change to it.

## The command line can log in again

`island auth login` checked your key against the wrong address and failed. Version 0.2.1 of the `island` CLI fixed that, and [0.2.2](https://github.com/archipelag-io/island-cli/releases/tag/v0.2.2) now shows the API's error message ("Job not found") instead of its code.

## Try it

- **Run a tool from code:** create an API key under [Settings](https://app.archipelag.io/settings), update the SDK, and pick a tool from the [Tool reference](https://docs.archipelag.io/tools/reference/).
- **Browse the API:** [api.archipelag.io](https://api.archipelag.io).
- **Try a tool without code:** every tool's page in the app has a **Try it** panel, for example [Resize](https://app.archipelag.io/cargo/resize).
- **Catch up:** [33 Tools, Signed, and Big Enough for Real Files](/news/tools-for-real-files/).
