/* Online Presence Co. chat: closed-ended (buttons only, no free text, no AI, nothing sent anywhere).
   Engine: chat-bubble by dmitrizzle (MIT), /vendor/chat-bubble/. Conversation adapted from /chat/local.json. */
(function () {
  var BOOK = '<a class="opc-chat-link" href="/local/book/">Book a free 15-minute call →</a>';
  var AUDIT = '<a class="opc-chat-link" href="/local/contact/">Send your details →</a>';
  var BACK = { question: "← Back to menu", answer: "menu" };
  var BOOKQ = { question: "📅 Book a call", answer: "book" };
  var MAIN = [   // the chat draws reply buttons bottom-up: the last one sits on top
    { question: "Send details instead", answer: "gap" },
    { question: "Talk to a person", answer: "person" },
    { question: "Common questions", answer: "questions" },
    { question: "What do you offer?", answer: "services" },
    BOOKQ
  ];
  function svc(text, slug) {
    return { says: [text, '<a class="opc-chat-link" href="/local/services/' + slug + '/">Read more →</a>'],
             reply: [BOOKQ, { question: "Other services", answer: "services" }, BACK] };
  }
  function faq(text) { return { says: [text], reply: [BOOKQ, { question: "More questions", answer: "questions" }, BACK] }; }
  var convo = {
    ice: { says: ["Hi! I can answer the common questions business owners ask us.", "What would you like to know?"], reply: MAIN },
    menu: { says: ["Something else?"], reply: MAIN },
    services: { says: ["We help businesses get found and win customers. Pick one:"], reply: [
      { question: "Websites", answer: "svc_websites" }, { question: "Google Business Profile", answer: "svc_gmaps" },
      { question: "Local SEO", answer: "svc_seo" }, { question: "AI search", answer: "svc_ai" },
      { question: "Calls, texts & booking", answer: "svc_leads" }, { question: "Hosting & care", answer: "svc_host" }, BACK] },
    questions: { says: ["Pick a question:"], reply: [
      { question: "Do I need a whole new website?", answer: "faq_0" }, { question: "What does it cost?", answer: "faq_1" },
      { question: "Can you get me to #1 on Google?", answer: "faq_2" }, { question: "How long does it take?", answer: "faq_3" },
      { question: "Who owns the website?", answer: "faq_4" }, { question: "Where are you based?", answer: "faq_5" }, BACK] },
    gap: { says: ["No time that suits you? Send your business name and town instead.", "We check Google, Maps and AI search and reply within one business day. Free, no commitment.", AUDIT],
           reply: [BOOKQ, { question: "Talk to a person", answer: "person" }, BACK] },
    book: { says: ["Pick a time that works. We call you, walk through how your business shows up online and what we would fix first.", BOOK],
            reply: [{ question: "Send details instead", answer: "gap" }, BACK] },
    person: { says: ["A real person answers every call, text and email. Pick one:",
              '<a class="opc-chat-link" href="tel:+16307650559">(630) 765-0559</a> (call or text)<br><a class="opc-chat-link" href="mailto:info@onlinepresenceco.com">info@onlinepresenceco.com</a><br>' + BOOK],
              reply: [BACK] },
    svc_websites: svc("A fast site built for phones that says what you do, where you work and how to reach you, with your real photos.", "websites"),
    svc_gmaps: svc("We claim or fix your Google profile: categories, hours, photos and service area, so you can show up on the map.", "google-maps"),
    svc_seo: svc("Pages for your main services and the towns you cover, written for what people actually search.", "local-seo"),
    svc_ai: svc("Clear, consistent facts so ChatGPT, Gemini and Google AI answers can describe you correctly. No one can guarantee a mention.", "ai-search"),
    svc_leads: svc("Tap-to-call and text buttons, a short request form, and every request sent to you right away.", "leads"),
    svc_host: svc("We host your site, keep it secure and update it when your business changes.", "hosting-care"),
    faq_0: faq("Not always. Sometimes fixing your Google profile and a few pages does more. The free call tells you which."),
    faq_1: faq("It depends on what you need, so there is no one-size price. You get a clear written quote after the free call, before any work starts."),
    faq_2: faq("No one can honestly promise a ranking. We fix what makes you hard to find and keep improving it."),
    faq_3: faq("A profile fix is quick; a full site takes longer. Your quote includes a timeline."),
    faq_4: faq("You do. Your domain and content stay yours."),
    faq_5: faq("We're based in Crystal Lake, Illinois and work with businesses across the U.S. You deal directly with the person doing the work.")
  };

  var MARK = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M51.32 28.82A20 20 0 1 1 33.74 14.08" fill="none" stroke="currentColor" stroke-width="9.5" stroke-linecap="round"/><circle cx="47.5" cy="15.5" r="7" fill="#ffc21a"/></svg>';
  var root = document.createElement("div");
  root.className = "opc-bot";
  root.innerHTML =
    '<button class="opc-bot-open" type="button" aria-label="Open chat: questions and booking" aria-expanded="false" aria-controls="opc-bot-panel">' + MARK + '<span>Questions? Chat</span></button>' +
    '<div class="opc-bot-panel" id="opc-bot-panel" role="dialog" aria-label="Chat with Online Presence Co." hidden>' +
      '<div class="opc-bot-head">' + MARK + '<div><b>Online Presence Co.</b><small>Quick answers, no forms</small></div>' +
      '<a class="opc-bot-book" href="/local/book/">Book now</a><button class="opc-bot-close" type="button" aria-label="Close chat">&times;</button></div>' +
      '<div class="opc-bot-body" id="opc-bot-body"></div>' +
    '</div>';
  document.body.appendChild(root);
  var btn = root.querySelector(".opc-bot-open"), panel = root.querySelector(".opc-bot-panel"), started = false;
  function open() {
    panel.hidden = false; root.classList.add("on"); btn.setAttribute("aria-expanded", "true");
    if (!started && window.Bubbles) {
      started = true;
      window.opcChat = new Bubbles(document.getElementById("opc-bot-body"), "opcChat", { animationTime: 120, typeSpeed: 3, widerBy: 2, sidePadding: 6 });
      window.opcChat.talk(convo);
    }
  }
  function close() { panel.hidden = true; root.classList.remove("on"); btn.setAttribute("aria-expanded", "false"); btn.focus(); }
  btn.addEventListener("click", function () { panel.hidden ? open() : close(); });
  root.querySelector(".opc-bot-close").addEventListener("click", close);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) close(); });
})();
