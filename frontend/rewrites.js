(() => {
  globalThis.env ??= {};
  env.hostTargets ??= [];

  async function commonsImageURL(query) {
    try {
      query = [...new Set(String(query ?? "").trim().toLowerCase().split(/\W+/))].join(" OR ").slice(0, 200);

      if (!query) {
        return null;
      }

      const params = new URLSearchParams({
        action: "query",
        generator: "search",
        gsrsearch: query,
        gsrnamespace: "6",
        gsrlimit: "10",
        prop: "imageinfo",
        iiprop: "url",
        iiurlwidth: "800",
        format: "json",
        formatversion: "2",
        origin: "*",
      });

      const response = await fetch(
        `https://commons.wikimedia.org/w/api.php?${params}`,
      );

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error.info);
      }

      const pages = data.query?.pages ?? [];

      for (const page of pages) {
        const info = page.imageinfo?.[0];

        if (info) {
          return info.thumburl ?? info.url ?? null;
        }
      }
    } catch (e) {
      console.warn(e)
    }
    return null;
  }

  const updateAttribute = (el, k, v) => {
    try {
      const val = el.getAttribute(k);
      if (val != v) {
        el.setAttribute(k, v);
      }
    } catch (e) {
      console.warn(e, el, k, v);
    }
  };

  const swapWiki = () => {
    document.title = decodeURIComponent(document.title);
    const docTitle = document.title;
    const artTitle = document.querySelector('.mw-page-title-main')?.textContent;
    let node, walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    while (node = walk.nextNode()) {
      if (node.parentElement.tagName == 'SCRIPT') {
        continue;
      }
      if (node.parentElement.tagName == 'STYLE') {
        continue;
      }
      let nodeText = node.textContent;
      nodeText = nodeText.replaceAll(/wikipedia/gi, 'Lenguapedia');
      if (artTitle && artTitle !== docTitle && location.href.includes('merge')) {
        nodeText = nodeText.replaceAll(RegExp(artTitle, 'gi'), docTitle);
      }
      if (nodeText != node.textContent) {
        node.textContent = nodeText;
      }

    }
    const singles = [...document.querySelectorAll(':not(:has(*)):not(style):not(script)')];
    for (const x of singles) {
      const txt = (x.textContent || x.innerText).replaceAll(/wikipedia/gi, 'Lenguapedia');
      if (txt != (x.textContent || x.innerText)) {
        x.textContent = txt;
      }
    }
    document.querySelector('[data-text="Dark"]')?.click?.();
  };

  for (const host of env.hostTargets) {
    [...document.querySelectorAll('a[href]')].forEach(x => updateAttribute(x, 'href', x.href.replace(host, location.host)));
  }
  const ie = [...document.querySelectorAll('img')];
  for (const i of ie) {
    i.dataset.count ||= 0;
    const search = String(i.getAttribute('alt') || i.src);
    i.onerror = (async () => {
      i.dataset.count++;
      if (i.dataset.count <= 5) {
        i.src = 'https://image-gen.lenguapedia-services.workers.dev?prompt=' + String(i.outerHTML).replaceAll(/src.+workers.dev/gi, '');
      } else {
        const im1 = commonsImageURL(String(search || i.outerHTML).replaceAll(/src.+workers.dev/gi, ''));
        const im2 = commonsImageURL(String(search || i.outerHTML).slice(search.length / 2));
        i.src = (await im1) || [...document.querySelectorAll('img[data-count="0"]')]?.pop?.()?.src;
        // i.style.filter = 'brightness(2) saturate(1.2)';
        i.style.mixBlendMode = "darken";
        //i.parentElement.style.filter= 'invert(1)';
        // i.style.filter= 'invert(1)';
        const bk = (await im2) || [...document.querySelectorAll('img[data-count="0"]')]?.pop?.()?.src;
        i.parentElement.style.backgroundImage = `url("${bk}")`;
        i.parentElement.style.backgroundSize = 'cover';
        i.parentElement.style.backgroundPosition = 'center';
        i.parentElement.style.backgroundRepeat = 'no-repeat';
      }
    });
  }
  const ax = [...document.querySelectorAll('main a[href]')];
  for (const x of ax) {
    x.href = '/wiki/' + x.textContent;
  }
  let clicked;
  document.addEventListener("readystatechange", () => {
    if (clicked) return;
    try {
      const btns = [...document.querySelectorAll('main #vector-appearance button')].filter(x => x.innerText == 'hide');
      if (!btns.length) {
        return;
      }
      btns.map(x => x.click());
    } catch {
      return;
    }
    clicked = true;
  });
  document.addEventListener("readystatechange", () => {
    swapWiki()
    const imgs = [...document.querySelectorAll('figure:has(img:not([loaded="true"]))')];
    for (const i of imgs) {
      (i.querySelector('img') ?? {}).src += String(i.textContent || i.innerText);
    }
  });
  swapWiki();
  const style = document.createElement('style');
  style.textContent = `
  button,title,a,th,thead,nav,b,strong,header,h1,h2,h3,h4{text-transform:capitalize;}
  
  img[src*="wikipedia-wordmark"],[class*="mw-logo"]{opacity:0 !important;}
  `;
  (document.body || document.firstElementChild).appendChild(style);
})();
(async () => {
  // await import('https://patrick-ring-motive.github.io/electric/color.js');
  // await import('https://patrick-ring-motive.github.io/electric/hooks.js');
})();

(() => {
  const onReady = fn => {
    if (['complete', 'interactive'].includes(document.readyState)) {
      fn();
    } else {
      document.addEventListener('DOMContentLoaded', fn);
    }
  };
  const redirect = () => {
    const doc = String((document.body || document.firstElemenChild).innerHTML).toLowerCase();
    if (/Does\s+Not\s+Have\s+An\s+Article\s+With\s+This\s+Exact\s+Name/i.test(doc)) {
      let query = decodeURIComponent(String(location.pathname.split("wiki")[1])).replaceAll('_', ' ');
      let parts = query.split(/\/|\s+/).map(x => x.trim()).filter(Boolean);
      let one;
      let two;
      if (parts.length > 1) {
        one = parts.slice(0, parts.length / 2).join(' ');
        two = parts.slice(parts.length / 2);
      } else {
        one = query.slice(0, query.length / 2);
        two = query.slice(query.length / 2).join(' ');
      }
      location.href =
        location.origin +
        "/merge/" +
        (
          [
            one,
            two
          ]
        ).join("/").replaceAll(',', ' ');
    }
  };
  onReady(redirect);
  document.addEventListener("readystatechange", redirect);
})();
