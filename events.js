(function initializeHistoryEventDatabase(global) {
  const events = [
    {
      year: -3100,
      yearLabel: "c. 3100 BCE",
      title: "Unification of Upper and Lower Egypt",
      explanation: "Narmer is traditionally associated with uniting Egypt into one kingdom.",
      position: 1,
      era: "Ancient"
    },
    {
      year: -2560,
      yearLabel: "c. 2560 BCE",
      title: "Great Pyramid of Giza Completed",
      explanation: "The Great Pyramid was built as the tomb of Pharaoh Khufu.",
      position: 2,
      era: "Ancient"
    },
    {
      year: -1754,
      yearLabel: "c. 1754 BCE",
      title: "Code of Hammurabi Created",
      explanation: "Babylonian king Hammurabi issued a famous collection of laws.",
      position: 3,
      era: "Ancient"
    },
    {
      year: -776,
      yearLabel: "776 BCE",
      title: "First Ancient Olympic Games",
      explanation: "The first recorded ancient Olympic Games were held at Olympia.",
      position: 4,
      era: "Ancient"
    },
    {
      year: -509,
      yearLabel: "509 BCE",
      title: "Roman Republic Founded",
      explanation: "Roman tradition dates the founding of the Republic to this year.",
      position: 5,
      era: "Classical"
    },
    {
      year: -399,
      yearLabel: "399 BCE",
      title: "Socrates Executed",
      explanation: "The Athenian philosopher was sentenced to death after his trial.",
      position: 6,
      era: "Classical"
    },
    {
      year: -332,
      yearLabel: "332 BCE",
      title: "Alexander Conquers Egypt",
      explanation: "Alexander the Great took control of Egypt and founded Alexandria.",
      position: 7,
      era: "Classical"
    },
    {
      year: -221,
      yearLabel: "221 BCE",
      title: "Qin Unifies China",
      explanation: "Qin Shi Huang united rival states and established the Qin dynasty.",
      position: 8,
      era: "Classical"
    },
    {
      year: -44,
      yearLabel: "44 BCE",
      title: "Julius Caesar Assassinated",
      explanation: "Roman senators assassinated Caesar on the Ides of March.",
      position: 9,
      era: "Classical"
    },
    {
      year: -27,
      yearLabel: "27 BCE",
      title: "Augustus Becomes First Roman Emperor",
      explanation: "The Senate granted Octavian the title Augustus, beginning imperial rule.",
      position: 10,
      era: "Classical"
    },
    {
      year: 79,
      yearLabel: "79 CE",
      title: "Mount Vesuvius Buries Pompeii",
      explanation: "A major eruption destroyed Pompeii and nearby Herculaneum.",
      position: 11,
      era: "Classical"
    },
    {
      year: 313,
      yearLabel: "313 CE",
      title: "Edict of Milan",
      explanation: "Roman emperors Constantine and Licinius granted religious toleration.",
      position: 12,
      era: "Late Antiquity"
    },
    {
      year: 476,
      yearLabel: "476 CE",
      title: "Western Roman Empire Falls",
      explanation: "Romulus Augustulus was deposed, commonly marking the empire's end.",
      position: 13,
      era: "Late Antiquity"
    },
    {
      year: 622,
      yearLabel: "622 CE",
      title: "The Hijra to Medina",
      explanation: "Muhammad and his followers migrated from Mecca to Medina.",
      position: 14,
      era: "Medieval"
    },
    {
      year: 800,
      yearLabel: "800 CE",
      title: "Charlemagne Crowned Emperor",
      explanation: "Pope Leo III crowned Charlemagne in Rome on Christmas Day.",
      position: 15,
      era: "Medieval"
    },
    {
      year: 1054,
      yearLabel: "1054 CE",
      title: "Great Schism",
      explanation: "Mutual excommunications divided the Eastern and Western churches.",
      position: 16,
      era: "Medieval"
    },
    {
      year: 1066,
      yearLabel: "1066 CE",
      title: "Norman Conquest of England",
      explanation: "William the Conqueror defeated Harold at the Battle of Hastings.",
      position: 17,
      era: "Medieval"
    },
    {
      year: 1215,
      yearLabel: "1215 CE",
      title: "Magna Carta Sealed",
      explanation: "King John accepted a charter limiting royal authority in England.",
      position: 18,
      era: "Medieval"
    },
    {
      year: 1453,
      yearLabel: "1453 CE",
      title: "Fall of Constantinople",
      explanation: "Ottoman forces captured Constantinople, ending the Byzantine Empire.",
      position: 19,
      era: "Early Modern"
    },
    {
      year: 1492,
      yearLabel: "1492 CE",
      title: "Columbus Reaches the Americas",
      explanation: "A Spanish-sponsored voyage reached Caribbean islands in the Americas.",
      position: 20,
      era: "Early Modern"
    },
    {
      year: 1517,
      yearLabel: "1517 CE",
      title: "Luther's Ninety-five Theses",
      explanation: "Martin Luther published arguments that helped spark the Reformation.",
      position: 21,
      era: "Early Modern"
    },
    {
      year: 1607,
      yearLabel: "1607 CE",
      title: "Jamestown Founded",
      explanation: "English settlers established Jamestown, the first permanent colony.",
      position: 22,
      era: "Early Modern"
    },
    {
      year: 1776,
      yearLabel: "1776 CE",
      title: "American Declaration of Independence",
      explanation: "Thirteen colonies declared their independence from Great Britain.",
      position: 23,
      era: "Modern"
    },
    {
      year: 1789,
      yearLabel: "1789 CE",
      title: "French Revolution Begins",
      explanation: "The storming of the Bastille became a symbol of the revolution.",
      position: 24,
      era: "Modern"
    },
    {
      year: 1804,
      yearLabel: "1804 CE",
      title: "Haiti Declares Independence",
      explanation: "Haiti became the first independent Black republic after revolution.",
      position: 25,
      era: "Modern"
    },
    {
      year: 1869,
      yearLabel: "1869 CE",
      title: "Suez Canal Opens",
      explanation: "The canal opened, connecting the Mediterranean and Red Seas.",
      position: 26,
      era: "Modern"
    },
    {
      year: 1914,
      yearLabel: "1914 CE",
      title: "World War I Begins",
      explanation: "War began in Europe after Austria-Hungary declared war on Serbia.",
      position: 27,
      era: "Modern"
    },
    {
      year: 1945,
      yearLabel: "1945 CE",
      title: "United Nations Founded",
      explanation: "The United Nations Charter took effect after World War II.",
      position: 28,
      era: "Modern"
    },
    {
      year: 1969,
      yearLabel: "1969 CE",
      title: "Apollo 11 Moon Landing",
      explanation: "Neil Armstrong and Buzz Aldrin became the first people to walk on the Moon.",
      position: 29,
      era: "Modern"
    },
    {
      year: 1991,
      yearLabel: "1991 CE",
      title: "Soviet Union Dissolved",
      explanation: "The Soviet Union officially ceased to exist at the end of 1991.",
      position: 30,
      era: "Modern"
    }
  ].map(Object.freeze);

  const chronologicalEvents = Object.freeze([...events].sort((a, b) => a.year - b.year));

  global.HistoryQuestEventDatabase = Object.freeze({
    events: Object.freeze(events),
    getByEra(era) {
      return chronologicalEvents.filter((event) => event.era === era);
    },
    getByPosition(position) {
      return chronologicalEvents.find((event) => event.position === position);
    },
    getChronologicalEvents() {
      return chronologicalEvents;
    }
  });
})(window);
