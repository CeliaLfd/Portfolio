/* ============================================
   ENTRY POINT — loaded as a module by src/layouts/Layout.astro
   One file per concept in this folder. Each init() returns early when its
   elements are not on the page.
============================================ */

import { initAboutStack } from './about-stack.js';
import { initAiWriting } from './ai-writing.js';
import { initAuditTour } from './audit-tour.js';
import { initBackLink } from './back-link.js';
import { initBeforeAfter } from './before-after.js';
import { initCursorLabel } from './cursor-label.js';
import { initComponentSpec } from './component-spec.js';
import { initEngineer } from './engineer.js';
import { initCarousel } from './carousel.js';
import { initReadingProgress } from './reading-progress.js';
import { initFun } from './fun.js';
import { initSiteLogo } from './site-logo.js';
import { initSiteNavigation } from './site-navigation.js';
import { initImageViewers } from './image-viewer.js';
import { initInterviews } from './interviews.js';
import { initLang, setLang } from './lang.js';
import { initNeedsLens } from './needs-lens.js';
import { initHighlights } from './highlight.js';
import { initPhotoActions } from './photo-actions.js';
import { initPlayOnView } from './play-on-view.js';
import { initContactCards } from './contact-card.js';
import { initPhotoGallery } from './photo-gallery.js';
import { initReveal } from './reveal.js';
import { initScaleBand } from './scale-band.js';
import { initSliders } from './slider.js';
import { initMarkers } from './marker.js';
import { initTimeline } from './timeline.js';
import { initWorkshopNotes } from './workshop-notes.js';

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
  initAboutStack();
  initPhotoActions();
  initComponentSpec();
  initPhotoGallery();
  initContactCards();

  // Case studies
  initBeforeAfter();
  initSliders();
  initScaleBand();
  initTimeline();
  initNeedsLens();
  initMarkers();
  initInterviews();
  initWorkshopNotes();
  initAuditTour();
  initAiWriting();

  // Fun
  initFun();
});
