  // Dans les sujets ordinaires du répertoire, le titre est purement visuel.
  // Garder son contenu exact, y compris si aucun bloc de statistiques ne le suit.
  function titresFiche(root){
    for(const titre of root.querySelectorAll('.titre')){
      if(active(titre)&&!concealed(titre,root))decorate(titre,'data-fdc-title');
    }
  }
  function hasTitles(root){
    return Array.from(root.querySelectorAll('.titre[data-fdc-title]')).some(t=>ornaments.get(t)?.attr==='data-fdc-title');
  }
