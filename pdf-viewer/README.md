# PDF Tools

A set of browser-only PDF utilities. Every tool runs client-side with
[pdf-lib](https://pdf-lib.js.org/) and [pdf.js](https://mozilla.github.io/pdf.js/) —
files are never uploaded anywhere.

Live: https://antare74.github.io/pdf-viewer/

## Tools

| | |
|---|---|
| `merge/` | Combine multiple PDFs |
| `split/` | Extract a range, split per page, or into custom parts |
| `organize/` | Reorder / duplicate / delete pages |
| `rotate/` | Rotate all or selected pages |
| `crop/` | Trim page margins by percentage |
| `pdf-to-jpg/` | Render pages to JPG/PNG (zipped) |
| `jpg-to-pdf/` | Build a PDF from images |
| `page-numbers/` | Stamp page numbers |
| `watermark/` | Text or image watermark |
| `sign/` | Draw a signature and place it on a page |
| `metadata/` | View / edit document properties |
| `compress/` | Re-rasterize pages at lower DPI to shrink size |
| `unlock/` | Remove owner-password permission restrictions |
| `extract-text/` | Pull the text layer out as plain text |
| `coordinate-viewer/` | Read back coordinates of a region on a page |

## Structure

```
pdf-viewer/
├── index.html                 hub / tool index
├── assets/
│   ├── css/pdf-tools.css       shared design system
│   ├── css/styles.css          coordinate-viewer styles
│   └── js/
│       ├── pdf-tools.js        shared helpers (dropzone, download, lazy lib loaders)
│       ├── script.js           coordinate-viewer logic
│       └── build/              pdf.min.js + pdf.worker.min.js (v3.2.146)
└── <tool>/index.html           one folder per tool, self-contained logic inline
```

`pdf-lib` and `JSZip` are loaded lazily from jsDelivr the first time a tool needs them.
