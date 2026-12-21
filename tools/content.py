"""Hand-written learning content for Shabd. Definitions come from Open English WordNet;
example sentences, sets, drills, roots and notes here are original to Shabd (CC BY 4.0)."""

# word | part of speech (n, v, a, r) | example sentence written for Shabd
SETS = {
"academic": ("Academic writing", "Words that make essays, reports and papers sound precise.", """
analyse|v|We analysed the survey responses from three colleges.
assess|v|The rubric helps us assess each student's argument fairly.
assume|v|The model assumes that the errors are independent.
coherent|a|Her report was short but coherent from start to finish.
comprehensive|a|The committee asked for a comprehensive review of the syllabus.
consistent|a|The results were consistent across both semesters.
constrain|v|A small budget constrained the size of the study.
contradict|v|The new data contradict the earlier claim.
crucial|a|Clean data is crucial for any machine learning project.
derive|v|We derived the formula from first principles.
discrepancy|n|There was a discrepancy between the two attendance records.
distinct|a|The two methods have distinct strengths.
empirical|a|The paper offers empirical evidence, not just opinion.
emphasise|v|The speaker emphasised the need for regular practice.
evaluate|v|Students evaluated three sources before choosing one.
evident|a|It was evident from the graph that sales had fallen.
explicit|a|The instructions were explicit about the word limit.
feasible|a|A pilot study showed the plan was feasible.
hypothesis|n|Our hypothesis was that peer teaching improves recall.
implication|n|The findings have clear implications for teachers.
inherent|a|Every survey has some inherent bias.
infer|v|From her tone, I inferred that she was unhappy.
integrate|v|The course integrates theory with lab work.
interpret|v|Different readers may interpret the poem differently.
justify|v|You must justify every assumption in your proposal.
notion|n|The notion that maths is only for some people is false.
objective|a|Try to give an objective account of what happened.
outcome|n|The outcome of the experiment surprised everyone.
paradigm|n|Online learning was a paradigm shift for many schools.
phenomenon|n|Exam stress is a common phenomenon among students.
plausible|a|That is a plausible explanation, but we need proof.
precise|a|Give a precise figure rather than a rough guess.
predominantly|r|The class is predominantly from rural districts.
preliminary|a|These are only preliminary results.
rigorous|a|The journal is known for its rigorous review process.
robust|a|The finding was robust to changes in the sample.
scrutiny|n|The budget came under close scrutiny.
significant|a|There was a significant rise in attendance.
subsequent|a|Subsequent studies confirmed the result.
substantial|a|The new policy brought substantial savings.
synthesise|v|A good review synthesises many studies into one picture.
tentative|a|We reached a tentative agreement on the dates.
thereby|r|She revised daily, thereby keeping the material fresh.
underlying|a|We need to fix the underlying problem, not the symptom.
validate|v|The tool was validated with data from two universities.
variable|n|Age was the only variable we did not control.
viable|a|Solar power is now a viable option for the campus.
conversely|r|Some students prefer videos; conversely, others learn best from books.
"""),
"speaking": ("Speaking & presentations", "Words that make talks, lectures and interviews clearer and livelier.", """
articulate|v|She articulated her idea in two simple sentences.
captivate|v|The storyteller captivated the whole audience.
clarify|v|Let me clarify what I meant by that.
compelling|a|He made a compelling case for the new timetable.
concise|a|Keep your answers concise in an interview.
convey|v|A good chart conveys the message at a glance.
elaborate|v|Could you elaborate on your second point?
eloquent|a|The principal gave an eloquent farewell speech.
emphatic|a|Her answer was an emphatic yes.
engaging|a|The lecture was engaging from start to finish.
enthusiasm|n|The team showed great enthusiasm for the project.
exemplify|v|This case study exemplifies good teamwork.
highlight|v|I want to highlight three key findings.
illustrate|v|Let me illustrate this with a short story.
insight|n|The talk gave us real insight into how markets work.
memorable|a|A memorable example helps the audience remember the point.
persuade|v|She persuaded the committee to fund the lab.
pivotal|a|That meeting was a pivotal moment in my career.
poignant|a|He shared a poignant memory of his first teacher.
profound|a|The book had a profound effect on me.
reiterate|v|Let me reiterate the main deadline.
resonate|v|Her story resonated with many first-year students.
spontaneous|a|The audience burst into spontaneous applause.
striking|a|There is a striking difference between the two graphs.
succinct|a|Give a succinct summary in under a minute.
summarise|v|To summarise, we need more data and more time.
vivid|a|He gave a vivid description of the flood.
anecdote|n|She opened her talk with a funny anecdote.
candid|a|Thank you for your candid feedback.
digress|v|Sorry, I digress; let us return to the main topic.
"""),
"workplace": ("Workplace & email", "Polite, clear words for emails, meetings and reports.", """
acknowledge|v|Please acknowledge receipt of this email.
allocate|v|We allocated two rooms for the workshop.
collaborate|v|The two departments collaborated on the event.
commence|v|The examination will commence at 10 a.m.
comply|v|All labs must comply with the safety rules.
consensus|n|The meeting ended without a consensus.
coordinate|v|She coordinated the admission process this year.
delegate|v|A good leader delegates routine tasks.
diligent|a|He is a diligent worker who never misses a deadline.
expedite|v|Could you expedite the approval of the leave form?
facilitate|v|The new portal facilitates fee payment.
implement|v|The college will implement the new policy next term.
initiative|n|She took the initiative to start a coding club.
liaise|v|Please liaise with the accounts office about the refund.
mandatory|a|Attendance at the orientation is mandatory.
negotiate|v|They negotiated a lower price for the projectors.
obligation|n|You have no obligation to reply today.
optimise|v|We optimised the timetable to reduce clashes.
prioritise|v|Prioritise the tasks that affect students first.
proactive|a|Be proactive and report problems early.
prompt|a|Thank you for your prompt reply.
pursuant|a|Pursuant to the circular, classes will start on Monday.
reconcile|v|The clerk reconciled the two fee registers.
redundant|a|Remove redundant slides before the review.
reimburse|v|The travel costs will be reimbursed within a month.
stakeholder|n|Parents are key stakeholders in a school.
streamline|v|The new form streamlines the approval process.
tentatively|r|The meeting is tentatively fixed for Friday.
transparent|a|The selection process was fair and transparent.
viable|a|Is the new course financially viable?
"""),
"describing": ("Describing people & ideas", "Precise words for character, quality and opinion.", """
ambiguous|a|The question was ambiguous, so many students answered differently.
astute|a|An astute observer would notice the error at once.
benevolent|a|The trust is run by a benevolent old teacher.
complacent|a|After two wins, the team became complacent.
conscientious|a|She is a conscientious student who checks every answer.
credible|a|We need a credible source for this claim.
cynical|a|He is cynical about every new government scheme.
frugal|a|My grandparents lived a frugal but happy life.
gregarious|a|Gregarious students enjoy group projects.
humble|a|Despite his success, he stayed humble.
impartial|a|A judge must remain impartial.
indifferent|a|He seemed indifferent to the result.
innovative|a|The school has an innovative approach to homework.
lucid|a|Her explanation of recursion was lucid and short.
meticulous|a|He keeps meticulous notes of every lab session.
mundane|a|Even mundane tasks can be done with care.
nostalgic|a|Old photos make me nostalgic about college days.
obsolete|a|Floppy disks are now obsolete.
optimistic|a|We are optimistic about the results.
pragmatic|a|We need a pragmatic solution, not a perfect one.
prudent|a|It is prudent to keep a backup of your thesis.
radical|a|The committee proposed a radical change to the exam pattern.
resilient|a|Children are often more resilient than we think.
sceptical|a|I am sceptical of claims without evidence.
tenacious|a|A tenacious researcher does not give up after one rejection.
versatile|a|Python is a versatile language.
vigilant|a|Stay vigilant about phishing emails.
witty|a|His witty remarks kept the class awake.
zealous|a|The zealous volunteers worked through the night.
"""),
"exam": ("Exam level (CAT, GRE, IELTS)", "Harder words that appear in competitive exams and good journalism.", """
aberration|n|One bad result was an aberration, not a trend.
alleviate|v|The new flyover should alleviate traffic jams.
ameliorate|v|Steps were taken to ameliorate working conditions.
anomaly|n|The sensor reading was an anomaly caused by heat.
arbitrary|a|The cut-off marks seemed arbitrary.
ascertain|v|We must ascertain the facts before acting.
audacious|a|It was an audacious plan to finish in one week.
belligerent|a|The belligerent customer shouted at the staff.
cacophony|n|A cacophony of horns filled the street.
capricious|a|The weather in the hills is capricious.
circumvent|v|They tried to circumvent the rules.
conundrum|n|Choosing between two good offers is a pleasant conundrum.
corroborate|v|Two witnesses corroborated her account.
debilitate|v|The illness debilitated him for months.
deleterious|a|Lack of sleep has deleterious effects on memory.
ephemeral|a|Social media fame is often ephemeral.
equivocal|a|The minister gave an equivocal answer.
exacerbate|v|Cutting the budget would exacerbate the problem.
fastidious|a|She is fastidious about formatting references.
gregarious|a|He is gregarious and makes friends easily.
impetuous|a|An impetuous decision can cost you later.
incessant|a|The incessant rain flooded the lower roads.
inexorable|a|The inexorable rise of prices worried families.
innocuous|a|The question seemed innocuous but was a trap.
lethargic|a|The heat made everyone lethargic.
magnanimous|a|She was magnanimous in victory.
mitigate|v|Trees help mitigate the effects of heat.
nonchalant|a|He was nonchalant about the exam the next day.
obfuscate|v|Jargon can obfuscate a simple idea.
ostentatious|a|They had an ostentatious wedding with three bands.
paucity|n|There is a paucity of data on rural schools.
pernicious|a|Rumours had a pernicious effect on the team.
precarious|a|The old bridge is in a precarious state.
prolific|a|He is a prolific writer with twenty books.
quintessential|a|Chai and samosa make the quintessential Indian snack.
recalcitrant|a|The recalcitrant printer jammed again.
reticent|a|She was reticent about her own achievements.
sagacious|a|The sagacious elder settled the dispute.
superfluous|a|Remove superfluous words from your essay.
ubiquitous|a|Smartphones are now ubiquitous in classrooms.
vindicate|v|The new data vindicated her theory.
volatile|a|Share prices have been volatile this week.
"""),
}

# Overused words and sharper options, with the situation each one fits.
UPGRADES = [
    ("very good", ["excellent", "outstanding", "superb"], "praise"),
    ("very bad", ["dreadful", "terrible", "poor"], "criticism"),
    ("very big", ["huge", "enormous", "vast"], "size"),
    ("very small", ["tiny", "minute", "minuscule"], "size"),
    ("very important", ["crucial", "essential", "vital"], "priority"),
    ("very difficult", ["challenging", "demanding", "arduous"], "effort"),
    ("very easy", ["effortless", "simple", "straightforward"], "effort"),
    ("very happy", ["delighted", "thrilled", "overjoyed"], "feeling"),
    ("very sad", ["heartbroken", "dejected", "sorrowful"], "feeling"),
    ("very tired", ["exhausted", "drained", "worn out"], "feeling"),
    ("very angry", ["furious", "livid", "enraged"], "feeling"),
    ("very scared", ["terrified", "petrified", "alarmed"], "feeling"),
    ("very clear", ["obvious", "evident", "lucid"], "clarity"),
    ("very fast", ["rapid", "swift", "brisk"], "speed"),
    ("very slow", ["sluggish", "gradual", "unhurried"], "speed"),
    ("very old", ["ancient", "aged", "antique"], "age"),
    ("very new", ["novel", "cutting-edge", "brand-new"], "age"),
    ("very careful", ["meticulous", "cautious", "thorough"], "care"),
    ("very interesting", ["fascinating", "intriguing", "compelling"], "interest"),
    ("very boring", ["tedious", "dull", "monotonous"], "interest"),
    ("very beautiful", ["stunning", "gorgeous", "exquisite"], "appearance"),
    ("very much", ["greatly", "deeply", "immensely"], "degree"),
    ("really good", ["excellent", "impressive", "first-rate"], "praise"),
    ("a lot of", ["many", "numerous", "a wealth of"], "quantity"),
    ("lots of", ["many", "plenty of", "abundant"], "quantity"),
    ("good", ["effective", "valuable", "sound"], "quality (say what kind of good)"),
    ("bad", ["poor", "harmful", "flawed"], "quality (say what kind of bad)"),
    ("nice", ["pleasant", "thoughtful", "kind"], "tone"),
    ("thing", ["factor", "issue", "aspect", "item"], "vagueness"),
    ("things", ["factors", "issues", "aspects", "items"], "vagueness"),
    ("stuff", ["material", "content", "items"], "vagueness"),
    ("get", ["obtain", "receive", "earn", "become"], "verb choice"),
    ("got", ["obtained", "received", "earned", "became"], "verb choice"),
    ("big", ["major", "significant", "large-scale"], "size or importance"),
    ("so many", ["countless", "numerous", "a great many"], "quantity"),
    ("kind of", ["somewhat", "rather", "fairly"], "hedging"),
    ("sort of", ["somewhat", "rather", "fairly"], "hedging"),
    ("basically", ["essentially", "in short", "(often best deleted)"], "filler"),
    ("actually", ["in fact", "(often best deleted)"], "filler"),
    ("obviously", ["clearly", "evidently", "(often best deleted)"], "filler"),
    ("in order to", ["to"], "wordiness"),
    ("due to the fact that", ["because"], "wordiness"),
    ("at this point in time", ["now", "currently"], "wordiness"),
    ("in spite of the fact that", ["although"], "wordiness"),
    ("it is important to note that", ["note that", "(often best deleted)"], "wordiness"),
    ("a large number of", ["many", "numerous"], "wordiness"),
    ("each and every", ["each", "every"], "wordiness"),
]

# Which word fits best? (sentence with ___, options, answer, why)
NUANCE = [
    ("The ___ Thar desert stretches across two countries.", ["vast", "big", "heavy"], "vast", "Vast suits wide open spaces; big is plain; heavy is about weight."),
    ("She gave a ___ answer: one sentence, nothing wasted.", ["succinct", "short", "abrupt"], "succinct", "Succinct is brief and complete; abrupt suggests rudely cut off."),
    ("He was ___ about the risks and told us everything.", ["candid", "blunt", "rude"], "candid", "Candid is honest in a good way; blunt can sound harsh; rude is impolite."),
    ("The ___ smell of jasmine filled the room.", ["fragrant", "smelly", "strong"], "fragrant", "Fragrant means pleasant-smelling; smelly is unpleasant."),
    ("The report was ___, covering every department.", ["comprehensive", "long", "complicated"], "comprehensive", "Comprehensive means it covers everything; long only means many pages."),
    ("We need a ___ plan that works with the money we have.", ["pragmatic", "cheap", "idealistic"], "pragmatic", "Pragmatic means practical and realistic."),
    ("The minister's ___ reply left everyone unsure of his view.", ["ambiguous", "vague", "wrong"], "ambiguous", "Ambiguous means open to two readings; vague means unclear and imprecise. Both fit; ambiguous is sharper here."),
    ("Constant criticism can ___ a student's confidence.", ["undermine", "reduce", "break"], "undermine", "Undermine means weaken gradually, often from below; it is the natural word with confidence."),
    ("The new evidence ___ her claim that the data were fake.", ["refuted", "denied", "rejected"], "refuted", "Refute means prove wrong with evidence; deny only means say it is false."),
    ("He is ___: he checks every reference twice.", ["meticulous", "slow", "fussy"], "meticulous", "Meticulous is careful in a positive way; fussy is mildly negative."),
    ("Prices rose ___ after the floods.", ["sharply", "highly", "hugely"], "sharply", "Prices rise or fall sharply; highly is used with adjectives (highly likely)."),
    ("The film's ending was deeply ___; many people cried.", ["moving", "emotional", "sad"], "moving", "Moving means it stirs emotion in the viewer; emotional often describes a person."),
    ("Please ___ the meeting to Thursday.", ["postpone", "delay", "cancel"], "postpone", "Postpone means move to a later date on purpose; delay can be accidental."),
    ("Her argument was ___ and hard to dispute.", ["compelling", "loud", "forceful"], "compelling", "Compelling means convincing; forceful is about the manner."),
    ("The old building is in a ___ condition and may collapse.", ["precarious", "bad", "dangerous"], "precarious", "Precarious means unstable and likely to fall or fail."),
    ("He made a ___ effort to finish the thesis on time.", ["concerted", "big", "strong"], "concerted", "Concerted effort is a fixed phrase: a determined, organised effort."),
    ("The two theories are ___: both can be true at once.", ["compatible", "similar", "same"], "compatible", "Compatible means able to exist together; similar means alike."),
    ("Rain is ___ in Cherrapunji.", ["frequent", "regular", "common"], "frequent", "Frequent describes how often events happen."),
    ("She showed great ___ in raising three children alone.", ["resilience", "strength", "power"], "resilience", "Resilience is the ability to recover from hardship."),
    ("The data ___ a link between sleep and marks.", ["suggest", "prove", "tell"], "suggest", "One study rarely proves; suggest is the honest, academic verb."),
    ("His ___ remarks offended the guests.", ["tactless", "honest", "direct"], "tactless", "Tactless means saying things that upset people through lack of care."),
    ("We ___ the budget to cover two more projects.", ["stretched", "increased", "extended"], "stretched", "Stretch a budget means make it cover more than planned."),
    ("The speaker's ___ voice kept us awake.", ["animated", "loud", "fast"], "animated", "Animated means lively and full of energy."),
    ("Social media trends are ___; they vanish in a week.", ["ephemeral", "short", "fast"], "ephemeral", "Ephemeral means lasting a very short time."),
    ("The committee reached a ___ decision.", ["unanimous", "full", "complete"], "unanimous", "Unanimous means everyone agreed."),
    ("He ___ the main points at the end of the lecture.", ["recapped", "repeated", "copied"], "recapped", "Recap means briefly sum up again; repeat means say the same again."),
    ("The policy had ___ consequences that nobody planned.", ["unintended", "unknown", "unwanted"], "unintended", "Unintended consequences is the standard phrase."),
    ("The town is ___ for its handloom sarees.", ["renowned", "known", "famous"], "renowned", "Renowned is a formal, strong version of famous."),
    ("Learning a language requires ___ practice.", ["consistent", "constant", "continuous"], "consistent", "Consistent means regular; constant means without stopping."),
    ("Her face was ___ when she heard the result.", ["radiant", "bright", "light"], "radiant", "Radiant describes a face glowing with happiness."),
]

# Common Latin and Greek roots
ROOTS = [
    ("bene", "good, well", ["benefit", "benevolent", "beneficial", "benefactor"]),
    ("bio", "life", ["biology", "biography", "antibiotic", "biodiversity"]),
    ("chron", "time", ["chronic", "chronology", "synchronize", "chronicle"]),
    ("cred", "believe", ["credible", "incredible", "credit", "credential"]),
    ("dict", "say, speak", ["predict", "contradict", "dictate", "verdict"]),
    ("duc, duct", "lead", ["conduct", "deduce", "induce", "educate"]),
    ("fid", "faith, trust", ["confident", "fidelity", "confide"]),
    ("flect, flex", "bend", ["reflect", "flexible", "deflect", "inflection"]),
    ("graph, gram", "write", ["autograph", "paragraph", "grammar", "telegram"]),
    ("ject", "throw", ["reject", "project", "inject", "eject"]),
    ("jud, jur", "law, judge", ["judicial", "prejudice", "jury", "jurisdiction"]),
    ("loc", "place", ["locate", "local", "relocate", "allocate"]),
    ("log, logy", "word, study", ["dialogue", "logic", "psychology", "ecology"]),
    ("luc, lum", "light", ["lucid", "illuminate", "luminous", "elucidate"]),
    ("mal", "bad", ["malfunction", "malnutrition", "malicious", "malpractice"]),
    ("manu", "hand", ["manual", "manuscript", "manufacture", "manipulate"]),
    ("mit, miss", "send", ["transmit", "submit", "mission", "emit"]),
    ("mort", "death", ["mortal", "immortal", "mortality", "mortgage"]),
    ("nov", "new", ["novel", "innovate", "renovate", "novice"]),
    ("omni", "all", ["omnipresent", "omnivore", "omniscient"]),
    ("pathy, path", "feeling, suffering", ["empathy", "sympathy", "apathy", "pathetic"]),
    ("ped, pod", "foot", ["pedal", "pedestrian", "tripod", "expedite"]),
    ("pend, pens", "hang, weigh", ["pending", "suspend", "pendulum", "dependent"]),
    ("phil", "love", ["philosophy", "philanthropy", "bibliophile"]),
    ("phon", "sound", ["telephone", "symphony", "phonetics", "microphone"]),
    ("port", "carry", ["transport", "portable", "export", "import"]),
    ("rupt", "break", ["erupt", "interrupt", "bankrupt", "disrupt"]),
    ("scrib, script", "write", ["describe", "prescription", "manuscript", "inscribe"]),
    ("sequ, secu", "follow", ["sequence", "consequence", "subsequent", "consecutive"]),
    ("spect, spic", "look", ["inspect", "spectator", "perspective", "conspicuous"]),
    ("struct", "build", ["construct", "structure", "instruct", "obstruct"]),
    ("tele", "far", ["telescope", "television", "telepathy", "teleport"]),
    ("ten, tain", "hold", ["retain", "tenant", "sustain", "tenacious"]),
    ("tract", "pull, drag", ["attract", "extract", "distract", "tractor"]),
    ("vers, vert", "turn", ["reverse", "convert", "divert", "versatile"]),
    ("vid, vis", "see", ["video", "vision", "evident", "visible"]),
    ("voc, vok", "call, voice", ["vocal", "advocate", "provoke", "vocabulary"]),
    ("anti", "against", ["antidote", "antibody", "antisocial", "antithesis"]),
    ("circum", "around", ["circumference", "circumstance", "circumvent"]),
    ("contra", "against", ["contradict", "contrary", "contrast", "contraband"]),
    ("hyper", "over, above", ["hyperactive", "hyperbole", "hypertension"]),
    ("inter", "between", ["interact", "interrupt", "international", "intervene"]),
    ("micro", "small", ["microscope", "microbe", "microcosm"]),
    ("poly", "many", ["polygon", "polyglot", "polymer", "monopoly"]),
    ("sub", "under", ["submarine", "subtle", "subordinate", "subconscious"]),
    ("trans", "across", ["transfer", "transparent", "transform", "transit"]),
    ("-cide", "kill", ["pesticide", "homicide", "insecticide"]),
    ("-phobia", "fear", ["claustrophobia", "hydrophobia", "xenophobia"]),
    ("-ology", "study of", ["sociology", "geology", "theology"]),
    ("-able, -ible", "can be done", ["readable", "visible", "credible", "edible"]),
]

# Indian English usage notes (accepted in India but often misunderstood elsewhere, or plain errors)
USAGE = [
    ("discuss about", "discuss", "Discuss already means talk about. 'We discussed the plan.'"),
    ("revert back", "reply / get back to you", "Revert means go back to an earlier state; in emails, write 'I will reply' or 'get back to you'."),
    ("do the needful", "please do what is needed / please send the form", "Say exactly what you need. It is clearer and sounds less formulaic."),
    ("prepone", "bring forward / move earlier", "Prepone is common in India but not understood everywhere."),
    ("pass out (of college)", "graduate", "Outside India, pass out means faint."),
    ("cousin brother / cousin sister", "cousin", "Cousin already covers both."),
    ("out of station", "out of town / away", "Out of station is mainly Indian English."),
    ("kindly", "please", "Kindly in every email sounds stiff; use please."),
    ("Myself Rahul", "I am Rahul / My name is Rahul", "Myself cannot be the subject of a sentence."),
    ("I am having a doubt", "I have a question", "Doubt in standard English means uncertainty or disbelief."),
    ("return back", "return", "Return already means go back."),
    ("reply back", "reply", "Reply already means respond."),
    ("repeat again", "repeat", "Repeat already means do again."),
    ("He is knowing the answer", "He knows the answer", "Know is not used in the -ing form for this meaning."),
    ("Today morning", "This morning", "Use this morning, this evening."),
    ("Updation", "Update", "Updation is not standard English."),
    ("Each and every", "Each / every", "One word is enough."),
    ("Order for food", "Order food", "Order takes the thing directly."),
    ("Explain me", "Explain to me", "Explain takes 'to' before the person."),
    ("Very much happy", "Very happy", "Very much goes with verbs ('I liked it very much')."),
    ("Since two years", "For two years", "Since is for a starting point (since 2023); for is for a length of time."),
    ("Mention about", "Mention", "Mention takes the thing directly."),
    ("Stress on", "Stress / emphasise", "As a verb: 'She stressed the deadline.'"),
    ("Good name", "Name", "'What is your good name?' sounds odd outside India; 'May I know your name?'"),
]

TOPICS = [
    "Describe a teacher who changed how you think.",
    "Should phones be allowed in classrooms? Take a side.",
    "Explain your favourite festival to someone from another country.",
    "What makes a good leader?",
    "Describe a problem in your city and one way to fix it.",
    "Talk about a book or film that surprised you.",
    "Is online learning as good as learning in a classroom?",
    "Describe a skill you learned the hard way.",
    "What would you change about exams in India?",
    "Explain how a mobile phone works to a child.",
    "Talk about a time you failed and what you learned.",
    "Should every student learn to code?",
    "Describe your perfect weekend.",
    "What is the best advice you have ever received?",
    "Talk about the role of AI in jobs over the next ten years.",
    "Describe a place in India everyone should visit.",
    "Should college attendance be compulsory?",
    "Talk about someone you admire who is not famous.",
    "What makes a presentation memorable?",
    "Describe your first day at college or at a new job.",
    "Is social media making us more connected or more lonely?",
    "Explain a hobby you would like to start.",
    "What does success mean to you?",
    "Talk about the importance of sleep for students.",
    "Describe a tradition in your family.",
    "Should cities ban private cars from the centre?",
    "Talk about a decision you are glad you made.",
    "What can schools do to reduce exam stress?",
    "Describe a journey you will never forget.",
    "Pitch an idea for a new app in one minute.",
]
