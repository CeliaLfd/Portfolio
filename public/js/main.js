/* ============================================
   ENTRY POINT — loaded as a module by src/layouts/Layout.astro
   One file per concept in this folder.
============================================ */

import { setLang, initLang } from './lang.js';
import { initReveal } from './reveal.js';
import { initPlayOnView } from './play-on-view.js';
import { initCardCursor } from './card-cursor.js';
import { initBeforeAfter } from './before-after.js';
import { initSliderWheel } from './slider-wheel.js';
import { initScaleBand } from './scale-band.js';
import { initTimeline } from './timeline.js';
import { initNeedsLens } from './needs-lens.js';
import { initSubheadingHighlight } from './subheading-highlight.js';
import { initInterviews } from './interviews.js';
import { initWorkshopNotes } from './workshop-notes.js';
import { initViewers } from './image-viewer.js';
import { initAuditTour } from './audit-tour.js';
import { initAiWriting } from './ai-writing.js';
import { initFun } from './fun.js';
import { initAboutShots } from './about-shots.js';
import { initHeader } from './header.js';
import { initBackLink } from './back-link.js';
import { initInspect } from './inspect.js';

// Called from onclick attributes (Header.astro)
window.setLang = setLang;

/* ============================================
   INIT
============================================ */

document.addEventListener('DOMContentLoaded', () => {
  initLang();
  initHeader();
  initBackLink();
  initReveal();
  initPlayOnView();
  initCardCursor();
  initBeforeAfter();
  initSliderWheel();
  initScaleBand();
  initTimeline();
  initNeedsLens();
  initSubheadingHighlight();
  initInterviews();
  initWorkshopNotes();
  initViewers();
  initAuditTour();
  initAiWriting();
  initFun();
  initAboutShots();
  initInspect();
});
