// Aus den Stimmprofilen unter lore/personen für den lokalen Prototyp übernommen.
const figurenstimmen = {
  "angela-schiemann": "Meine Tastatur hat auch im Homeoffice Heimvorteil.",
  "christian-roder": "Hier, ein kleines Schild aus den Polygonen, die noch übrig waren.",
  "christoph-marchetti": "Die Hardware ist fertig, der Pickup steht nur ein kleines bisschen quer.",
  "daniel-hilpert": "Warte, das sind Gaussian Splats, ich erklär dir das eben kurz von ganz vorne.",
  "david-blunk": "Der Server läuft, die Lizenzen laufen, und jetzt ist die Hantel dran.",
  "dennis-gordt": "Schau auf den Testlaptop, dann weißt du vor dem Gegner, was er gleich macht.",
  "dennis-rappl": "Ich hab Urlaub und bin nur fürs Mittagessen hier.",
  "dennis-toni-wuerger": "Wenn ich jetzt schon da bin, bin ich für morgen sogar zu früh.",
  "elke": "Hebt kurz die Füße, ich muss da einmal durch.",
  "gabriel-schneider": "Luke passt auf Siggi auf, ich kümmere mich um den Rest.",
  "hermann-fuchs": "Wenn ich das heute noch rendere, zählt morgen trotzdem als frei.",
  "julian-herbold": "Bei mir läuft es, und diesmal sogar auf deinem Rechner.",
  "katha": "Ich bin seit heute früh hier, aber dieses Fiepen ist neu.",
  "kim-michelle-treib": "Ich modelliere der Figur erst mal eine Jacke, mir ist schon beim Zuschauen kalt.",
  "leon-beckmann": "Wenn du das Kabel hältst, kann ich behaupten, es ist zugentlastet.",
  "melissa-marie-dannewitz": "Dein Ticket hat Priorität, genau wie die sieben davor.",
  "michael": "Ich übernehme das, solange Siggi vor der Tür bleibt.",
  "michael-mack": "Die Freigabe hast du, jetzt mach was draus.",
  "oliver-queck": "Wenn es blinkt, darf man draufdrücken, zumindest war das der Plan.",
  "philip": "Den Zeitplan krieg ich hin, den Energydrink kannst du behalten.",
  "robin": "Ich hab dafür ein Meeting angesetzt, und du bist schon mitten drin.",
  "sabrina": "Alles ist vorbereitet, bis auf das Sieb in der Spüle.",
  "samira-proegler": "Wenn sich der Propeller dreht, bin ich offiziell wach.",
  "stefanie-haupt": "Siggi kriegt noch eine Streicheleinheit, dann exportiere ich die Animation.",
  "stephan-kazek": "Ich kenn den Fehler, der war schon vor dem Umzug da.",
  "thomas": "Ich erkläre das noch einmal, sobald der Heizlüfter warm ist.",
  "thomas-faul": "Der Wackelkontakt sitzt fest, ich hab trotzdem zweimal nachgemessen.",
  "tirsa-reeh": "Ich kann alles animieren, nur die Heizung bewegt sich keinen Millimeter.",
  "victoria": "Victoria mit c, und wer mich einholt, kriegt meinen Energydrink.",
  "viktorib": "Viktoria mit k, und in Unity gibt es mich nur einmal."
};

function figurenstimmeDatei(id) {
  return `./audio/figuren/${id}.mp3`;
}
