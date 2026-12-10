- Keep custom menu elements and product-detail styling in the existing text_styles JSON and render them through shared public/editor components; this preserves storage and visual fidelity without a second menu model.
- Keep zoom on react-zoom-pan-pinch; menu sections use selection and within-section reordering, never free coordinates. Detail editing retains react-rnd with scale-correct measurements. Why: menu geometry stays fluid without changing the separate detail editor.
- Keep menu and content edits in one reversible history and autosave changed rows through the existing RLS client; previews must not submit orders or ratings.
- Store suggested booking times in booking_design and intersect them with public_slots for the selected date/party; never infer table availability in the browser.

- Menu areas share MenuSections and menu-sections helpers; cover only holds bounded media/logo with preset anchors and optional sticky positioning, header owns quick actions, and products only edit through their inspector. Why: public and editor render the same geometry.
- Menu templates never show the venue name in the header; there is no name/intro header item; MenuHeader renders one `sr-only` h1 with it. Why: the owner removed the visible name from every template, while pages still need a heading.
