LEAF PDF LIBRARY
================
A self-contained HTML, CSS and JavaScript website for reading and annotating PDFs.

GETTING STARTED
1. Extract the entire ZIP first. Keep the folder structure intact.
2. On Windows, open index.html using current Chrome or Edge. No internet is
   required for the bundled PDF viewer. If local-file storage is blocked by your
   browser, host the folder as a static website instead.
3. For laptop and phone access, upload all extracted files and the vendor folder
   to a static website host (for example, GitHub Pages). Open the same website
   address in Chrome or Safari. Opening index.html directly from iPhone Files
   may only show a preview instead of running the web app.
4. Add PDF: choose one or more files. Try the sample book to test the controls.

FEATURES
- Realistic 3D curved-paper turns with printed front/back textures, moving
  shadows, and corner lift in single-page, two-page and cover layouts. WebGL with
  Canvas 2D fallback. Turn with arrows, keyboard, touch swipes, mouse drags,
  or bottom-page corners; use the page number and slider to jump directly.
  Reduced-motion preferences are respected.
- Three layout buttons: Single (one page at a time), Double (1–2, 3–4, ...),
  and Cover (page 1 as the front cover, the last PDF page as the back cover,
  and all interior pages in two-page spreads). Odd-page PDFs get a virtual
  blank beside the final interior page; it is never added to the PDF.
  Both covers open and close as rigid hardback boards, with visible thickness,
  a slower hinge rotation and heavier shadows. Interior pages still curl. Use the Front cover
  and Back cover shortcuts to jump directly to either. Covers are sized to
  match a half-spread in books with interior pages. The layout choice is
  remembered for each book.
  New books default to Double on laptop and Single on smaller screens.
- Edge-to-edge PDF book rendering. Every source PDF page fills one uniform
  book sheet completely, with no added white margins, cropping, continuation
  sheets, or internal page scrolling. The reader uses ordinary interior page
  proportions for that book; if a source page differs in aspect ratio, the
  display scales its width and height independently to fit the full sheet.
  The original PDF bytes, page count, dimensions, and source-coordinate
  annotations remain unchanged. Page turns use the same full-page rendering.
- Zoom controls; scroll while zoomed. Choose Read to swipe or pan.
- Pen, straight line (underline), highlighter, circle/ellipse, square/rectangle
  and eraser. Custom colors and stroke size; undo/redo.
- Sticky note: choose Sticky note, tap a PDF page (or drag a box), and
  type directly inside the note. No note dialog or separate Save button.
  Tap a note in Read or Select mode to edit its text; text saves as you type.
  Use the toolbar's note color and text size controls to customize it.
  Drag the small top grip to move a note while typing, or select and drag the
  note; drag the frame handles to resize it. A click outside ends text editing.
  If the note is too small to show all its saved text, enlarge it or scroll
  within the inline text field while editing. Notes appear in page turns and
  in the annotated PDF export.
- Select: tap an existing mark, drag the selection frame to move it, or
  drag a resize handle. Straight-line endpoints can be adjusted individually.
  Tap the red X directly on any selected object's frame to DELETE that object.
  This works for highlights, lines, drawings, shapes, and sticky notes. Undo
  restores the deleted object, including any text entered in a sticky note.
  The toolbar checkmark deselects without deleting; Delete mark also deletes.
  Use arrow keys
  to nudge a selected mark, Shift+arrow for a larger step, or Escape to deselect.
  Moving/resizing works with mouse or touch and is part of undo/redo history.
- Annotations are drawn on PDF pages, saved in IndexedDB and preserved at
  different zoom levels and screen sizes. Eraser removes whole annotations.
- Library search and sorting, PDF covers, reading progress, bookmarks, rename,
  original PDF download and book deletion.
- Export PDF creates a separate flattened, image-based annotated PDF.
  The original file stays unchanged; text in the exported copy is not selectable.
- Library backup exports a JSON file containing PDF files and annotations.
  Restore imports copies (it does not overwrite existing books).

STORAGE
Books and annotations stay in this device's browser storage for the current
website address (or local file location). There is no account, server, or
cross-device synchronization. Private browsing, clearing site data, moving a
local file, or browser storage eviction can remove or hide your library.
Use Export library backup regularly; restore the backup on another device to
transfer your books and annotations. Browser quotas depend on the device.
Very large or complex PDFs can take time or exceed device memory.

FILES
index.html, styles.css, app.js, page-turn.js, annotation-edit.js, sticky-notes.js, sample.js: website source
vendor/: Mozilla PDF.js 5.6.205 classic-script offline bundles, embedded PDF.js
binary resources and their licenses. The classic-script adaptation allows
file:// use. PDF.js is licensed under Apache 2.0; bundled resource licenses
are retained in the corresponding vendor subfolders. Original sample PDF
content is included in sample.js.
