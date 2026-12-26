  // Commun au préfiltre, au lecteur courant et aux reprises d’archives.
  const customCards='.ny-carte-tcg,.ny-carte-front,.ny-carte-back,.blur';
  const reservedZones = [customCards,
    'code','pre','blockquote','q','textarea','form','script','style','template',
    '[contenteditable]:not([contenteditable="false"])','.signature','.sig','.postprofile',
    '.quote','.quotecontent','.spoiler','.post-signature','.signature_div','.postprofile-info','.bestiaire-fiche','.fiche-personnage','.profil','.codebox','.code','.spoiler_content','.FdCCode',
  ].join(',');
  const excluded = [reservedZones,
    '.FdCBase','.FdCVahresh','.CV56','.dr56','[data-fdc]','[data-fdc-team]',
    '.capacité_spéciale','.capacité_spéciale_active','.capacité-spéciale','[data-fdc-ignore]'
  ].join(',');
