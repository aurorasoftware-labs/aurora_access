# Third-party assets

Tesseract.js and tesseract.js-core use Apache License 2.0; license copies are in public/ocr. English trained data comes from https://tessdata.projectnaptha.com/4.0.0/eng.traineddata.gz. Hindi, Marathi, Gujarati, Tamil, Telugu and Bengali models come from the Tesseract tessdata_fast repository (https://github.com/tesseract-ocr/tessdata_fast), licensed under Apache License 2.0; see public/ocr/LICENSE-tessdata.txt. The language manifest records sizes. Users explicitly prepare or remove static OCR packs; document content is not cached by the service worker.

DOCX export uses the MIT-licensed docx library; its license is distributed in the installed package. Export writes real OOXML documents with heading styles. This does not certify every accessibility requirement of exported documents.

EPUB/DAISY and DOCX package inspection use MIT-licensed fflate. Book files are parsed as text/media in memory, with entry/expanded-size limits; encrypted-resource declarations are rejected. LinkeDOM is a development-only DOM parser used for synthetic checks and is not shipped in the web bundle.
