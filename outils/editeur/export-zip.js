// Export statique du registre et de ses images. ZIP standard sans recompression.
(function (global) {
  'use strict';
  const encoder = new TextEncoder();
  const crcTable = Uint32Array.from({length: 256}, (_, n) => {
    for (let bit = 0; bit < 8; bit++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0);
    return n;
  });
  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) crc = (crc >>> 8) ^ crcTable[(crc ^ bytes[i]) & 255];
    return (crc ^ 0xffffffff) >>> 0;
  }
  function zip(registry) {
    const files = [], index = [], paths = new Set();
    const here = typeof location === 'undefined' ? global.location : location;
    const root = /^https:\/\//i.test(here?.href) ? new URL('../', here.href).href : '';
    const max = 0xffffffff;
    let offset = 0, indexSize = 0;
    function add(path, bytes) {
      const name = encoder.encode(path);
      if (paths.has(path.toLowerCase())) throw Error('Deux fichiers portent le même nom.');
      paths.add(path.toLowerCase());
      if (paths.size >= 65535 || name.length > 65535 ||
          offset + 30 + name.length + bytes.length >= max) {
        throw Error('Registre trop volumineux pour un ZIP standard.');
      }
      // Les deux en-têtes partagent les mêmes champs, de la version à la longueur du nom.
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);
      local.setUint16(6, 0x0800, true); // UTF-8
      local.setUint16(12, 0x0021, true); // 1er janvier 1980 pour un export reproductible
      local.setUint32(14, crc32(bytes), true);
      local.setUint32(18, bytes.length, true);
      local.setUint32(22, bytes.length, true);
      local.setUint16(26, name.length, true);
      const entry = new DataView(new ArrayBuffer(46));
      entry.setUint32(0, 0x02014b50, true);
      entry.setUint16(4, 20, true);
      new Uint8Array(entry.buffer, 6, 24).set(new Uint8Array(local.buffer, 4, 24));
      entry.setUint32(42, offset, true);
      files.push(local, name, bytes);
      index.push(entry, name);
      offset += 30 + name.length + bytes.length;
      indexSize += 46 + name.length;
    }
    const portraits = registry.portraits.map(p => {
      if (!p.src) return p;
      if (/^https:\/\//i.test(p.src)) {
        // Le ZIP complète le site existant. Ne réécrire que son propre original,
        // sans requête ni fragment. Les liens externes restent des liens.
        if (root && p.src.startsWith(root)) {
          const src = p.src.slice(root.length);
          if (src === 'webp/' + p.id + '.webp' && /^[a-z0-9_-]{1,80}$/i.test(p.id)) return {...p, src};
          const path = /^(art|uploads)\/([a-z0-9_-]{1,80})\.(webp|jpg|png)$/i.exec(src);
          if (path && path[2] === p.id && (p.lot >= 2 || path[1] === 'uploads')) return {...p, src};
        }
        return p;
      }
      const match = /^data:image\/(jpeg|png|webp);base64,/i.exec(p.src);
      if (!match || typeof p.id !== 'string' || !/^[a-z0-9_-]+$/i.test(p.id)) {
        throw Error('Image ou identifiant de portrait invalide.');
      }
      const format = match[1].toLowerCase();
      const ext = format === 'jpeg' ? 'jpg' : format;
      const original = global.HUDOriginaux;
      const collision = original && Object.hasOwn(original, p.id) && original[p.id][0] === ext;
      const src = (collision ? 'uploads/' : 'art/') + p.id + '.' + ext;
      const binary = atob(p.src.slice(match[0].length));
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      add(src, bytes);
      return {...p, src};
    });
    // Les marqueurs de migration appartiennent à la sauvegarde locale.
    const output = {version: registry.version, portraits, opacity: registry.opacity};
    add('data/portraits.json', encoder.encode(JSON.stringify(output, null, 2) + '\n'));
    if (offset + indexSize + 22 >= max) throw Error('Archive ZIP trop volumineuse.');
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, paths.size, true);
    end.setUint16(10, paths.size, true);
    end.setUint32(12, indexSize, true);
    end.setUint32(16, offset, true);
    return new Blob([...files, ...index, end], {type: 'application/zip'});
  }
  global.DuralasPack = Object.freeze({zip});
})(window);
