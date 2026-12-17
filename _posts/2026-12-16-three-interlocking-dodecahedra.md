---
title: Three interlocking dodecahedra
description: A two-step guide to assembling three interlocking Zometool dodecahedra.
lang: en
layout: post
permalink: /2026/12/16/three-interlocking-dodecahedra.html
---

<style>
  .dodecahedra-viewer {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 1;
    border: 0;
  }

  @media (max-width: 650px) {
    .dodecahedra-viewer {
      width: calc(100% + 30px);
      margin-inline: -15px;
    }
  }

  .dodecahedra-step {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: .5rem 1rem;
    margin: 1rem 0 .75rem;
  }
  .dodecahedra-step h2 { margin: 0; font-size: 1.25rem; }
  .dodecahedra-step button { white-space: normal; }
  #dodecahedra-instruction { margin: .75rem 0 2rem; }
  .dodecahedra-photos {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: .75rem;
    margin: 1rem 0 .5rem;
  }
  .dodecahedra-photos img { display: block; width: 100%; height: auto; }
</style>

<div class="dodecahedra-step">
  <h2 id="dodecahedra-stage" aria-live="polite">Finished model</h2>
  <button type="button" class="btn btn-primary" id="dodecahedra-next">Start assembly</button>
</div>

<iframe id="dodecahedra-viewer" class="dodecahedra-viewer" title="Three interlocking dodecahedra assembly viewer"
        src="{{ '/2026/12/16/three-interlocking-dodecahedra/viewer.html' | relative_url }}"></iframe>

<p id="dodecahedra-instruction">Drag to rotate the three interlocking dodecahedra.</p>

<h2>The physical build</h2>

<figure>
  <div class="dodecahedra-photos">
    <a href="{{ '/2026/12/16/three-interlocking-dodecahedra/finished-build-view-1.jpg' | relative_url }}">
      <img src="{{ '/2026/12/16/three-interlocking-dodecahedra/finished-build-view-1.jpg' | relative_url }}"
           alt="Three interlocking dodecahedra built with blue struts and white balls, viewed along the symmetry axis"
           width="3024" height="3024" loading="lazy">
    </a>
    <a href="{{ '/2026/12/16/three-interlocking-dodecahedra/finished-build-view-2.jpg' | relative_url }}">
      <img src="{{ '/2026/12/16/three-interlocking-dodecahedra/finished-build-view-2.jpg' | relative_url }}"
           alt="The same physical build viewed from the opposite end of its symmetry axis"
           width="3024" height="3024" loading="lazy">
    </a>
  </div>
  <figcaption>Views from opposite ends of the threefold axis.</figcaption>
</figure>

<script>
  (() => {
    const viewer = document.querySelector("#dodecahedra-viewer");
    const title = document.querySelector("#dodecahedra-stage");
    const instruction = document.querySelector("#dodecahedra-instruction");
    const button = document.querySelector("#dodecahedra-next");
    const steps = [
      [2, title.textContent, instruction.textContent, button.textContent],
      [1, "Step 1. Interlock the pentagons", "Start with two pentagons sharing one edge for each of the three pieces. Rotate the model to see which struts pass through each opening.", "Next: Finish the dodecahedra"],
      [2, "Step 2. Complete the dodecahedra", "Complete each piece into a dodecahedron using B0 struts.", "Back to Step 1"]
    ];
    let current = 0;

    function showModel() {
      viewer.contentWindow.postMessage({ type: "dodecahedra-step", step: steps[current][0] }, location.origin);
    }

    viewer.addEventListener("load", showModel);
    button.addEventListener("click", () => {
      current = current === 1 ? 2 : 1;
      const [, heading, text, action] = steps[current];
      title.textContent = heading;
      instruction.textContent = text;
      button.textContent = action;
      showModel();
    });
  })();
</script>
