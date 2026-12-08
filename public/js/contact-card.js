/* ============================================
   CONTACT CARD (src/components/ContactCard.astro, src/styles/components/contact-card.css)
   - The postmark carries today's date, the month in Roman numerals as on
     old French postmarks (18 · XI · 26)
   - It lands on the stamp once the card is in view (is-stamped)
============================================ */

const MONTHS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export function initContactCards() {
  const cards = document.querySelectorAll('[data-contact-card]');
  if (!cards.length) return;

  const now = new Date();
  const date = `${now.getDate()} · ${MONTHS[now.getMonth()]} · ${String(now.getFullYear()).slice(-2)}`;

  cards.forEach((card) => {
    card.querySelectorAll('[data-contact-card-date]').forEach((el) => (el.textContent = date));

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        card.classList.add('is-stamped');
        io.disconnect();
      },
      { threshold: 0.5 },
    );
    io.observe(card);
  });
}
