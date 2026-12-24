// Widget Chatbase: memuat embed resmi Chatbase memakai ID dari atribut data-chatbase-id
(function () {
  const scriptHalaman = document.currentScript;
  const chatbaseId = scriptHalaman?.dataset.chatbaseId;
  const domain = scriptHalaman?.dataset.domain || 'www.chatbase.co';
  if (!chatbaseId) return;

  if (!window.chatbase || window.chatbase('getState') !== 'initialized') {
    window.chatbase = (...arguments_) => {
      if (!window.chatbase.q) window.chatbase.q = [];
      window.chatbase.q.push(arguments_);
    };
    window.chatbase = new Proxy(window.chatbase, {
      get(target, prop) {
        if (prop === 'q') return target.q;
        return (...args) => target(prop, ...args);
      },
    });
  }

  const onLoad = function () {
    const script = document.createElement('script');
    script.src = 'https://www.chatbase.co/embed.min.js';
    script.id = chatbaseId;
    script.domain = domain;
    document.body.appendChild(script);
  };

  if (document.readyState === 'complete') onLoad();
  else window.addEventListener('load', onLoad);
})();
