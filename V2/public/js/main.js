/* ============================================
   ENTRY POINT — loaded as a module by src/layouts/Layout.astro
   One file per concept in this folder. Each init() returns early when its
   elements are not on the page.
============================================ */

import { setLang, initLang } from './lang.js';
import { initSiteLogo } from './site-logo.js';
import { initSiteNavigation } from './site-navigation.js';
import { initReadingProgress } from './reading-progress.js';
import { initBackLink } from './back-link.js';
import { initReveal } from './reveal.js';
import { initPlayOnView } from './play-on-view.js';
import { initHighlights } from './highlight.js';
import { initCursorLabel } from './cursor-label.js';
import { initCarousel } from './carousel.js';
import { initDoubleExposure } from './double-exposure.js';
import { initPhotoActions } from './photo-actions.js';
import { initComponentSpec } from './component-spec.js';
import { initPhotoGallery } from './photo-gallery.js';
import { initContactCards } from './contact-card.js';
import { initBeforeAfter } from './before-after.js';
import { initSliderWheel } from './slider-wheel.js';
import { initScaleBand } from './scale-band.js';
import { initTimeline } from './timeline.js';
import { initNeedsLens } from './needs-lens.js';
import { initSubheadingHighlight } from './subheading-highlight.js';
import { initInterviews } from './interviews.js';
import { initWorkshopNotes } from './workshop-notes.js';
import { initImageViewers } from './image-viewer.js';
import { initAuditTour } from './audit-tour.js';
import { initAiWriting } from './ai-writing.js';
import { initFun } from './fun.js';
import { initEngineer } from './engineer.js';

// Called from onclick attributes (LanguageToggle.astro)
window.setLang = setLang;

/* ============================================
   INIT
============================================ */

document.addEventListener('DOMContentLoaded', () => {
  // Shell: every page
  initLang();
  initSiteLogo();
  initSiteNavigation();
  initBackLink();
  initReveal();
  initPlayOnView();
  initImageViewers();
  initEngineer();

  // Home
  initReadingProgress();
  initHighlights();
  initCursorLabel();
  initCarousel();
  initDoubleExposure();
  initPhotoActions();
  initComponentSpec();
  initPhotoGallery();
  initContactCards();

  // Case studies
  initBeforeAfter();
  initSliderWheel();
  initScaleBand();
  initTimeline();
  initNeedsLens();
  initSubheadingHighlight();
  initInterviews();
  initWorkshopNotes();
  initAuditTour();
  initAiWriting();

  // Fun
  initFun();
});
