  function portrait(name,url,ratio=1.5) {
    const id=identify(name);
    if(!id) return;
    if(url && !/^(?:blob:[^"()\s]+|https:\/\/[^"()\s]+|data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+)$/.test(url)) return;
    if(!url) profiles.delete(id);
    else{
      const {category,portraitOpacity}=profiles.get(id)||presets.get(id)||{};
      profiles.set(id,{name,src:url,ratio:limit(ratio,.01,100),x:50,y:28,zoom:100,category,portraitOpacity});
    }
  }
