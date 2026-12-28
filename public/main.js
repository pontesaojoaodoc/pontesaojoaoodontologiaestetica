const menuButton = document.querySelector('.menu-toggle');
const mainNav = document.querySelector('#main-nav');

if (menuButton && mainNav) {
  menuButton.addEventListener('click', () => {
    const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', String(!isOpen));
    menuButton.setAttribute('aria-label', isOpen ? 'Abrir menu' : 'Fechar menu');
    mainNav.classList.toggle('is-open', !isOpen);
  });

  mainNav.addEventListener('click', (event) => {
    if (event.target instanceof HTMLAnchorElement) {
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', 'Abrir menu');
      mainNav.classList.remove('is-open');
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', 'Abrir menu');
      mainNav.classList.remove('is-open');
      menuButton.focus();
    }
  });
}

const conversionAreas = [
  ['.site-header', 'header'],
  ['.hero', 'hero'],
  ['.service-card', 'service_card'],
  ['.needs-section', 'needs_section'],
  ['.steps-section', 'steps_section'],
  ['.faq-section', 'faq'],
  ['.contact-section', 'contact'],
  ['.site-footer', 'footer'],
  ['.whatsapp-float', 'floating_whatsapp']
];

const LEADS_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzeD6tJIP4sm6o5ffpmt2wO5iMja2bmzvk9Pm_rZs8LWyFQT8KGxUjeFHin7wtgnpec8g/exec';

function getCampaignData() {
  const params = new URLSearchParams(window.location.search);
  return {
    utm_source: params.get('utm_source') || '',
    utm_medium: params.get('utm_medium') || '',
    utm_campaign: params.get('utm_campaign') || '',
    utm_term: params.get('utm_term') || '',
    utm_content: params.get('utm_content') || ''
  };
}

function sendLeadToSheets(payload) {
  const body = JSON.stringify(payload);
  if (navigator.sendBeacon) {
    const sent = navigator.sendBeacon(
      LEADS_ENDPOINT,
      new Blob([body], { type: 'text/plain;charset=UTF-8' })
    );
    if (sent) return;
  }
  fetch(LEADS_ENDPOINT, {
    method: 'POST',
    mode: 'no-cors',
    keepalive: true,
    headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
    body
  }).catch(() => {});
}

const leadModal = document.querySelector('#lead-modal');
const leadForm = document.querySelector('#lead-form');
const leadError = document.querySelector('#lead-error');
let leadOrigin = 'other';
let leadHref = 'https://wa.me/5511963181163';

function openLeadModal(link) {
  if (!leadModal) return;
  leadHref = link.getAttribute('href') || leadHref;
  const area = conversionAreas.find(([selector]) => link.closest(selector));
  leadOrigin = area ? area[1] : 'other';
  leadModal.hidden = false;
  leadModal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
  window.setTimeout(() => document.querySelector('#lead-name')?.focus(), 30);
}

function closeLeadModal() {
  if (!leadModal) return;
  leadModal.hidden = true;
  leadModal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('modal-open');
  if (leadError) leadError.textContent = '';
}

document.querySelectorAll('[data-lead-close]').forEach((element) => {
  element.addEventListener('click', closeLeadModal);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && leadModal && !leadModal.hidden) closeLeadModal();
});

if (leadForm) {
  leadForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const formData = new FormData(leadForm);
    const nome = String(formData.get('nome') || '').trim();
    const telefone = String(formData.get('telefone') || '').trim();
    const interesse = String(formData.get('interesse') || '').trim();
    if (!nome || !telefone) {
      if (leadError) leadError.textContent = 'Informe seu nome e seu WhatsApp para continuar.';
      return;
    }

    const campaign = getCampaignData();
    const message = [
      'Olá! Vim pelo site da Ponte São João e gostaria de agendar uma avaliação.',
      `Nome: ${nome}`,
      `WhatsApp: ${telefone}`,
      interesse ? `Como posso ajudar: ${interesse}` : ''
    ].filter(Boolean).join('\n');
    const destination = new URL(leadHref);
    destination.search = `?text=${encodeURIComponent(message)}`;
    sendLeadToSheets({
      nome,
      telefone,
      pagina: window.location.href,
      origem: campaign.utm_source || 'whatsapp_form',
      termo: [campaign.utm_campaign, campaign.utm_content, campaign.utm_medium, campaign.utm_term, leadOrigin].filter(Boolean).join(' | '),
      evento: 'whatsapp_form_submit',
      canal: 'whatsapp',
      placement: leadOrigin,
      destino: destination.toString(),
      referrer: document.referrer,
      interesse,
      ...campaign
    });
    window.open(destination.toString(), '_blank', 'noopener,noreferrer');
    leadForm.reset();
    closeLeadModal();
  });
}

document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;
  const link = event.target.closest('a[href^="https://wa.me/"]');
  const phoneLink = event.target.closest('a[href^="tel:"]');
  if (!link && !phoneLink) return;

  if (link && leadModal) {
    event.preventDefault();
    openLeadModal(link);
    return;
  }

  const activeLink = link || phoneLink;
  const href = activeLink.getAttribute('href') || '';
  const area = conversionAreas.find(([selector]) => activeLink.closest(selector));
  const channel = link ? 'whatsapp' : 'phone';
  const placement = area ? area[1] : 'other';
  const campaign = getCampaignData();

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: 'lead_contact_click', channel, placement, ...campaign });
  if (channel === 'phone' && typeof window.gtag === 'function') {
    window.gtag('event', 'phone_call_click', {
      event_category: 'lead',
      event_label: placement,
      value: 1,
      ...campaign
    });
  }

  sendLeadToSheets({
    nome: channel === 'whatsapp' ? 'Lead WhatsApp' : 'Clique telefone',
    telefone: '',
    pagina: window.location.href,
    origem: campaign.utm_source || channel,
    termo: [campaign.utm_campaign, campaign.utm_content, campaign.utm_medium, campaign.utm_term, placement].filter(Boolean).join(' | '),
    evento: channel === 'whatsapp' ? 'whatsapp_click' : 'phone_click',
    canal: channel,
    placement,
    destino: href,
    referrer: document.referrer,
    ...campaign
  });
});

const year = document.querySelector('#current-year');
if (year) year.textContent = String(new Date().getFullYear());
