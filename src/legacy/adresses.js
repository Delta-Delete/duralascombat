  // Un sujet, la liste exacte des messages et les seules règles autorisées.
  // Une adresse peut activer plusieurs règles. Aucune règle par défaut.
  const archiveTargets=[
    [1804,[53822,55430,56559,58827],'bonusBataille'],
    [2039,[62820,63078,65055,65401,65739,67167],'bonusDartiques'],
    [2242,[66562,66577],'duelEnveloppe'],
    [2249,[66734],'tourellesArretees'],
    [2445,[71147,71366,71578],'bonusKhali'],
    [2488,[72488,72746],'bonusKhali'],
    [2819,[82635],'joueursRitournelle'],
    [2819,[84698,86154],'duelRitournelle'],
    [3032,[89499,91349,96775,100330,115303,115306,115318],'donjonTempete'],
    [3041,[86808,86903],'degatsAvantVitesse','duelVs'],
    [3094,[87991,92060,92391],'degatsAvantVitesse'],
    [3210,[90558,90563,90591,90671,90727],'vaguesSkarniennes'],
    [3253,[92047,92385],'degatsAvantVitesse'],
    [3708,[102542,103269],'lectureFinale','captureFilet'],
    [3732,[103854,104378],'auraNeivin'],
    [3734,[115084,129477,140893],'donjonTempete'],
    [3765,[104094],'lectureFinale'],
    [3772,[103740],'lectureFinale'],
    [3796,[104262],'lectureFinale'],
    [3912,[107206,107213,107270,107279],'lectureFinale'],
    [4098,[114023],'vynotyx','mirageEhawee'],
    [4098,[115023,115629,116192,116316],'vynotyx'],
    [4141,[113074,115631],'contratKelpis'],
    [4169,[115101,115261,116858,118562,119057,119881,129479,140894,166931],'donjonTempete'],
    [4212,[112522,113819,114988],'diablotins'],
    [4212,[115550],'lectureFinale','fosse','atomise'],
    [4338,[117612,117804,117945,118019],'libellesIsonade'],
    [4344,[115896,116072,116149,116846,117138,117438],'partitionsHoly'],
    [4410,[118039,118207,119052],'mirageEhawee'],
    [4473,[118101],'mirageAra'],
    [4622,[123274],'lectureFinale'],
    [4626,[119919],'rejetonsImbriques','finRejetons'],
    [4626,[120045,120240,122970],'rejetons'],
    [4632,[119986],'lectureFinale'],
    [4707,[123537,124427,127096],'specialisationsKashay'],
    [4771,[123269,123357,123851],'jeunesDiablotins'],
    [4834,[126795],'listesIsonade'],
    [4840,[124496],'mirageEhawee','guerreFaction'],
    [4879,[125316,125439,126172,126916,127262],'lectureFinale'],
    [4883,[125614,126092,126898],'mirageAra'],
    [4888,[125615],'mirageAra'],
    [4894,[125327,126965],'lectureFinale'],
    [5127,[158091],'kelpis'],
    [5181,[129198,129432,130976,133943,133947],'lectureFinale'],
    [5258,[131146,132321],'capacitesItaliques'],
    [5306,[131023,131119,131407,131521,131559],'duelLivre'],
    [5445,[133373,133472,133693,134825],'lectureFinale'],
    [5578,[135401],'lectureFinale','invocationPartielle'],
    [5581,[135440],'lectureFinale'],
    [6154,[151425],'finGig'],
    [6158,[146878,146905,146962,146970,146981],'lectureFinale'],
    [6221,[148050,148225],'lectureFinale'],
    [6244,[148581,148935,149035,149990,149995,150005],'lectureFinale','ficheCentree'],
    [6291,[149706,149776,149787],'captureManta'],
    [6454,[151658,153523,154468],'listeCrepuscule'],
    [6957,[160279,161581,162909,163584],'listeAlyena'],
    [7024,[162468,162783],'listeGuivres'],
    [7260,[166660],'arene'],
    [7344,[167005,167199],'listeDuel'],
    [7349,[167080,169316],'listeClique'],
    [7364,[167305],'titreBloque'],
    [7377,[167696],'vaisseaux']
  ];
  const archiveIndex=new Map();
  for(const [topic,posts,...rules] of archiveTargets){
    for(const id of posts)archiveIndex.set(topic+'/p'+id,rules);
  }
  function archiveHas(root,rule){
    if(!root)return false;
    const topic=/^\/t([1-9]\d*)(?:p\d+)?(?:[-/#?]|$)/.exec(root.ownerDocument.location?.pathname||'')?.[1];
    if(!topic)return false;
    const post=root.closest('.post[id]')?.id;
    return archiveIndex.get(topic+'/'+post)?.includes(rule)===true;
  }
