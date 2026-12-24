// A browser port of typecat (github.com/alanoic/typecat), using its real dictionary.
(() => {
  const input = document.querySelector('#cat-in');
  const output = document.querySelector('#cat-out');
  const WORD = /[\p{L}\p{M}\p{N}'’]+/gu;
  let dictionary;

  function translate(word) {
    const [, before, core, after] = word.match(/^(['’]*)(.*?)(['’]*)$/su);
    if (!core) return word;
    const key = core.replaceAll('’', "'").toUpperCase();
    if (!Object.hasOwn(dictionary, key)) return before + core.toUpperCase() + after;
    return dictionary[key] === '' ? null : before + dictionary[key] + after;
  }

  function catspeak(text) {
    let out = '', last = 0;
    for (const match of text.matchAll(WORD)) {
      const end = match.index + match[0].length, word = translate(match[0]);
      out += text.slice(last, Math.max(match.index, last));
      last = end;
      if (word !== null) out += word;
      // A dropped word takes one neighbouring space with it.
      else if (/[ \t]/.test(text[end] ?? '')) last = end + 1;
      else out = out.replace(/[ \t]$/, '');
    }
    return out + text.slice(last);
  }

  let loading;
  // The dictionary is only downloaded once someone uses the demo.
  const load = () => loading ??= new Promise(done => {
    const script = document.createElement('script');
    script.src = 'js/typecat-dictionary.js';
    script.onload = () => { dictionary = window.typecatDictionary; done(); };
    script.onerror = () => { loading = undefined; done(); };
    document.head.append(script);
  });

  input.addEventListener('focus', load);
  input.addEventListener('input', async () => {
    await load();
    output.textContent = dictionary ? catspeak(input.value) || '…' : 'The dictionary did not load. Type again to retry.';
  });
  window.catspeak = async text => { await load(); return catspeak(text); };
})();
