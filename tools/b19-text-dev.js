(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B19_HELPERS;
  const add = window.B19_ADD;

  const G = 'Text Tools';
  const S = (v, fb) => {
    const s = v == null ? '' : String(v);
    return s === '' ? (fb == null ? '' : String(fb)) : s;
  };
  const N = (v, fb) => {
    const n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(/,/g, ''));
    return Number.isFinite(n) ? n : fb;
  };
  const toLines = (s) => String(s == null ? '' : s).replace(/\r\n?/g, '\n').split('\n');
  const clip = (s, n) => {
    const t = String(s == null ? '' : s);
    return t.length > n ? t.slice(0, Math.max(0, n - 1)) + '\u2026' : t;
  };
  const padR = (s, n) => {
    const t = String(s == null ? '' : s);
    return t.length >= n ? t : t + ' '.repeat(n - t.length);
  };
  const padL = (s, n) => {
    const t = String(s == null ? '' : s);
    return t.length >= n ? t : ' '.repeat(n - t.length) + t;
  };
  const rule = (ch, n) => ch.repeat(Math.max(3, n));
  const sortedKey = (w) => String(w).toLowerCase().split('').sort().join('');
  const plain = (s) => String(s == null ? '' : s);
  const bool = (v) => /^(yes|true|on|1|enable|include)$/i.test(String(v == null ? '' : v).trim());

  /* ------------------------------------------------------------------ *
   * Small curated English word list, used only for anagram matching.    *
   * ------------------------------------------------------------------ */
  const WORD_SOURCE = [
    'abide abler abode about above abuse acorn acted actor acute adapt adopt adore adult after again agent agile agree ahead aisle alarm album alert algae alien align alive alley allow alloy alone along aloud alpha altar alter amber amble amend ample amply angel anger angle angry ankle annex annoy anvil apart apple apply apron arbor arena argue arise armor aroma arose array arrow arson aside asset atlas attic audio audit aural avail avert avoid await awake award aware awful',
    'bacon badge badly bagel baker balmy banjo barge basic basil basin basis batch bathe baton beach beard beast began begin begun being belle belly below bench berry berth beset bevel bible bicep biker bilge birch birth bison blame bland blank blaze bleak bleat bleed blend bless blimp blind blink bliss blitz bloat block bloke blond blood bloom blown blues bluff blunt blurb blurt blush board boast bogus bonus boost booth boots borax botch bough bound bowed bowel boxer brace braid brain brake brand brash brass brave bravo brawl bread break breed briar brick bride brief brine bring brink brisk broad broke brook broom broth brown brunt brush brute buddy budge buggy build built bulge bulky bully bunch bunny burst buyer bylaw',
    'cabin cable cacao cache cadet cagey camel cameo canal candy canoe canon caper carat cargo carol carry carve caste catch cater cause cease cedar cello chair chalk champ chant chaos charm chart chase chasm cheap cheat check cheek cheer chess chest chick chili chill chime china chirp chive choir choke chord chore chose chuck chunk churn chute cider cigar cinch civic civil claim clamp clang clank clash clasp class clean clear cleat clerk click cliff climb cling clink cloak clock clone close cloth cloud clout clove clown cluck clump clung coach coast cobra cocoa colon color comet comic comma coral couch cough could count court cover covet crack craft cramp crane crank crash crate crave crawl craze crazy cream credo creed creek creep crepe crept crest cried crime crimp crisp croak crock crone crook croon cross crowd crown crude cruel crumb crush crust crypt cubic cumin curio curly curry curse curve cycle',
    'daily dairy daisy dance dandy datum daunt dealt death debit debug debut decal decay decor decoy defer deity delay delta demon denim dense depot depth derby deter devil diary dicey digit dimly diner dirt dirty disco ditch diver dizzy dodge dogma doing dolly donor donut doubt dough dowel downy dozen draft drain drama drank drape drawl drawn dread dream dress dried drift drill drink drive droll drone drove drown druid drunk dryer duchy dummy dunes dusky dusty dwarf dwell dwelt dying',
    'eager eagle early earth easel eaten eater ebony edict edify eerie eight eject elate elbow elder elect elegy elite elope elude elven email ember emcee empty enact ended endow enemy enjoy ennui ensue enter entry envoy epoch equal equip erase erect erode error erupt essay ester ethic ethos evade event every evict evoke exact exalt excel exert exile expel extra exude exult',
    'fable facet faded fairy faith false famed fancy farce fatal fated fault favor feast feign felon fence feral ferry fetal fetch fever fewer fiber field fiend fiery fifth fifty fight filed filet filly filth final finch finer fired first fiver fixed flail flair flake flame flank flare flash flask fleck fleet flesh flick flier fling flint flirt float flock flood floor flora floss flour flout flown fluid fluke flung flunk flush flute flyer foamy focal focus foggy foist folks folly foray force forge forgo forte forth forty forum found foyer frail frame frank fraud freak freed fresh friar fried frill frisk frock frond front frost froth frown froze fruit fudge fugue fully fumed fungi funky funny furor furry fussy fuzzy',
    'gable gaffe gaily gains gamma gaunt gauze gavel gecko geese genie genre ghost ghoul giant giddy given giver gizmo glade gland glare glass glaze gleam glean glide glint gloat globe gloom glory gloss glove glued gnome going goofy gorge gouge gourd grace grade graft grail grain grand grant grape graph grasp grass grate grave gravy graze great greed green greet grief grill grime grimy grind gripe groan groin groom grope gross group grout grove growl grown gruel gruff grunt guard guava guess guest guide guild guile guilt guise gulch gummy gusto gusty',
    'habit hairy halve handy happy hardy harsh haste hasty hatch haunt haven havoc hazel heart heavy hedge hefty heist hello hence herbs heron hertz hilly hinge hippo hitch hoard hobby hoist holly homer honey honor horde horse hotel hound house hover human humid humor hurry husky hutch hydro hyena hyper',
    'icing ideal idiom idiot idler image imbue impel imply inane inbox incur index inept inert infer ingest inlet inner input inter intro irate irony islet issue itchy ivory',
    'jaunt jazzy jeans jelly jewel jiffy joint joker jolly joust judge juice juicy jumbo jumpy junta juror',
    'kappa karma kayak kebab keel kelp kiosk kitty knack knave knead kneel knelt knife knock knoll known koala krill',
    'label labor laden ladle lager lance lapel lapse large larva laser lasso latch later lathe latte laugh layer leach leafy leaky leant leaps learn lease leash least leave ledge leech leery lefty legal lemon lemur level lever libel light liken lilac limbo limit linen liner linger lingo lipid liter lithe liver livid llama loath lobby local lodge lofty logic loose lorry loser louse lousy lover lower loyal lucid lucky lumen lumpy lunar lunch lunge lurch lurid lusty lying lyric',
    'macaw macho macro madam madly magic magma major maker mambo mamma mango mangy mania manic manly manor maple march marsh marry mask mason match matte maybe mayor meant medal media medic melon mercy merge merit merry messy metal meter metro micro midst might milder mimic mince miner minor minus mirth miser mixed mocha model modem moist molar money month moody moose moral morph motel motif motor mound mount mourn mouse mouth movie mower mucus muddy mulch mummy mural murky mushy music musty muted myrrh',
    'nadir naive naked nanny nasal nasty naval navel needy nerve never newer newly newsy niche niece night ninja ninth noble noise noisy nomad north notch noted novel nudge nurse nutty nylon',
    'oaken oasis obese occur ocean octet offer often olive omega onion onset opera opine optic orbit order organ other otter ought ounce outer outdo overt ovoid owing owner oxide ozone',
    'paddy pagan paint panel panic paper parka parse party pasta paste patch patio pause paved pearl pecan pedal penny perch peril petal petty phase phone photo phrase piano picky piece piety pilot pinch pique pitch pivot pixel pizza place plaid plain plane plank plant plate plaza plead pleat pluck plumb plume plump plush poems point poise poker polar polka poppy porch pouch pound power press price pride prime print prior prism prize probe prone proof prose proud prove prowl proxy prune pulse punch pupil puppy purse pushy',
    'quack quail quaint quake qualm quart queen query quest queue quick quiet quill quilt quirk quota quote',
    'rabbi radar radio rafts raise rally ramen ranch range rapid ratio raven reach react ready realm rebel rebus recap refer regal reign relax relay relic remit renal renew repay reply reset resin retro rhino rhyme rider ridge rifle right rigid rinse ripen risen risky rival river roast robin robot rocky rodeo rogue roman rooms roost roots ropes rotor rouge rough round route rover royal ruddy rugby ruler rumor rural rusty',
    'saber sable sadly safer saint salad salon salsa salty salve sandy satin sauce saucy sauna savor scald scale scalp scant scarf scare scarf? scene scent scoop scoop? scout scowl scrap screw scrub scuba sedan seize sense serum serve seven sever sewer shack shade shady shaft shake shaky shale shall shame shape share shark sharp shave shawl shear sheep sheer sheet shelf shell shift shine shiny shirt shock shone shore short shout shove shown shrub shrug shush siege sieve sight sigma silky silly since sinew siren sixth sixty skate skewer skill skimp skirt skull slack slain slant slate sleep sleet slept slice slick slide slime slimy sling slink slope slosh sloth slump slung slurp slush small smart smash smear smell smelt smile smirk smite smoke smoky snack snail snake snaky snare snarl sneak sneer snide sniff snipe snore snort snout snowy snuck soapy sober soggy solar solid solve sonar sonic sooth sorry sound south space spade spare spark spasm spawn speak spear speck speed spell spend spent spice spicy spike spill spilt spine spiny spire spite splat split spoil spoke spoon sport spout spray spree sprig spurn spurt squad squat squib stack staff stage stain stair stake stale stalk stall stamp stand stare stark start state stave steak steal steam steel steep steer stem stern stick stiff still stilt sting stink stint stock stoic stole stomp stone stony stood stool stoop store stork storm story stout stove strap straw stray strip strut stuck study stuff stump stung stunt style suave sugar suite sulky sunny super surge surly sushi swamp swarm swath swear sweat sweep sweet swell swept swift swine swing swipe swirl swoop sword swore sworn syrup',
    'table taboo tacit tacky taffy taint taken taker talon tango tangy taper tapir tardy tarot taste tasty taunt tawny teach tease teddy teeth tempo tempt tenet tenor tense tenth tepee tepid terse testy thank theft their theme there these thick thief thigh thing think third thong thorn those three threw throb throw thumb thump tibia tidal tiger tight tilde timer timid tinge tipsy tired titan toast today token tonal tonic tooth topaz topic torch torso total totem touch tough towel tower toxic trace track tract trade trail train trait tramp trash tread treat trend triad trial tribe trick tried tries trill trims trite troll troop trope trout truce truck truly trump trunk trust truth tulip tumor tunic turbo tutor twang tweak tweed tweet twice twine twirl twist typal',
    'udder ulcer ultra umbra unbar uncle uncut under undue unfit unify union unite unity unlit until upset urban urged usage usher usual utter',
    'vague valet valid valor value valve vapor vault vegan venom venue verge verse verso vicar video vigil vigor villa vinyl viola viper viral virus visit visor vista vital vivid vixen vocal vodka vogue voice voter vouch vowel',
    'wacky wafer wager wagon waist waltz waned wanna waste watch water waver waxen weary weave wedge weedy weigh weird whale wheat wheel where which while whirl whisk white whole whose widen wider widow width wield wince windy wiser witch witty woken woman women wood? woozy wordy world worry worse worst worth would wound woven wrath wreck wrest wring wrist write wrong wrote',
    'xenon xerox',
    'yacht yearn yeast yield yodel yokel young yours youth yummy',
    'zebra zesty zonal zoned'
  ].join(' ').replace(/\?/g, ' ');

  const WORD_EXTRA = [
    'ace act add ado aft age ago aid ail aim air ale all and ant any ape apt arc are ark arm art ash ask asp ate awe axe aye bad bag ban bar bat bay bed bee beg bet bib bid big bin bit boa bob bog boo bow box boy bra bud bug bum bun bus but buy bye cab cad cam can cap car cat caw cob cod cog con coo cop cot cow coy cry cub cue cup cur cut dab dad dam day den dew did die dig dim din dip doe dog don dot dry dub dud due dug duo dye ear eat ebb eel egg ego eke elf elk elm emu end eon era err eve ewe eye fad fan far fat fed fee fen few fib fig fin fir fit fix flu fly foe fog for fox fry fun fur gag gal gap gas gel gem get gig gin gnu god got gum gun gut guy gym had hag ham has hat hay hem hen her hew hex hid him hip his hit hoe hog hop hot how hub hue hug hum hut ice icy ilk ill imp ink inn ion ire irk its ivy jab jam jar jaw jay jet jig job jog jot joy jug jut keg key kid kin kit lab lad lag lap law lax lay led leg let lid lie lip lit lob log lot low lug lye mad man map mar mat maw may men met mew mid mix mob mod mop mow mud mug mum nab nag nap nay net new nib nil nip nod nor not now nub nun nut oak oar oat odd ode off oft oil old one opt orb ore our out owe owl own pad pal pan par pat paw pay pea peg pen pep per pet pew pie pig pin pit ply pod pop pot pro pry pub pug pun pup put rag ram ran rap rat raw ray red ref rev rib rid rig rim rip rob rod rot row rub rue rug rum run rut rye sac sad sag sap sat saw say sea see set sew she shy sin sip sir sit six ski sky sly sob sod son sop sow soy spa spy sty sub sue sum sun sup tab tad tag tan tap tar tax tea tee ten the thy tic tie tin tip toe ton too top tot tow toy try tub tug tux two urn use van vat vet vex via vie vow wad wag wan war was wax way web wed wee wet who why wig win wit woe wok won woo wry yak yam yap yaw yea yen yes yet yew yin yip yon you zap zed zen zip zoo',
    'able acid acre aged also area army aunt away baby back bail bake ball band bank bare barn base bath beam bean bear beat beef been beer bell belt bend bent best bike bill bind bird bite blow blue boat body boil bold bolt bomb bond bone book boot born boss both bowl bulk bull burn bury bush busy cake call calm came camp card care case cash cast cave cell chat chip city clad clam claw clay clip club coal coat code coil coin cold come cook cool cope copy cord core cork corn cost cozy crab crew crib crop crow curl',
    'dark dare dart dash data date dawn dead deal dear debt deck deed deep deer desk dial dice diet dime dine dire dirt dish disk dive dock does doll dome done doom door dose dove down drag draw drew drip drop drum dual duck duel duke dull dumb dune dusk duty each earn ease east easy edge edit else emit envy even ever evil exam exit face fact fade fail fair fall fame farm fast fate fear feat feed feel feet fell felt fern file fill film find fine fire firm fish fist five flag flat flaw flea fled flee flew flip flow foam foil fold folk food fool foot ford fork form fort foul four free frog from fuel full fund fuse gain gala game gate gave gear gene gift girl give glad goal goat goes gold golf gone good gown grab gram gray grew grid grim grin grip grow gulf hail hair half hall hand hang hard harm harp hate haul have hawk head heal heap hear heat heel held hell help herb herd here hero hide high hill hint hire hold hole home hook hope horn hose host hour huge hull hunt hurt icon idea idle idol inch into iron item jack jade jail jazz jean join joke jump jury just keen keep kept kick kind king kiss kite knee knew knot know lace lack lady laid lake lamb lamp land lane last late lawn lead leaf lean leap left lend lens less lent lied life lift like limb lime limp line link lion lips list live load loaf loan lock logo long look loop lord lose loss lost loud love luck lump lung lure made mail main make male mall many mark mask mass mast mate math maze meal mean meat meet melt menu mere mesh mild mile milk mill mind mine mint miss mist mode moon moor more moss most moth move much must mute name navy near neat neck need nest news next nice nine node none noon norm nose note noun oath obey odds okay once ones only onto open oral oven over pace pack page paid pail pain pair pale palm park part pass past path pave peak pear peat peck peel peer pelt',
    'pick pile pill pine pink pipe plan play plot plow plug plum plus poem poet pole poll pond pool poor pore pork port pose post pour pray prep prey prod prop pull pulp pump pure push quit quiz race rack rage raid rail rain rake ramp rang rank rare rash rate read real ream reap rear reed reef reek reel rein rely rent rest rice rich ride ring rink riot ripe rise risk road roam roar robe rock rode role roll roof room root rope rose rush rust safe sage sail sake sale salt same sand sane sang sank save scar seal seam seat seed seek seem seen seep self sell send sent',
       'ship shoe shop shot show shut sick side sift sigh sign silk sing sink site size skew skid skin skip slab slam slap slat sled slid slim slip slot slow slug snap snow soak soap soar sock soda sofa soft soil sold sole solo some song soon sore sort soul soup sour span spar spat spit spun spur stab stag stay stem step stew stir stop stow stub stud stun such suit sung sunk sure surf swam swan swap swat sway swim tack tail take tale talk tall tame tank tape task taut team teak teal tear tell tend tent term test text than that thaw thee them then they thin this thus tick tide tidy tier tile till tilt time tine tint tiny tire toad toll tomb tone tool toot torn toss tour town toys trap tray tree trek trim trio trip trot true tube tuck tuna tune turf turn tusk twin type unit upon urea urge used user vain vale vane vary vase vast vein vend vent verb very vest veto vibe vice view vine visa void volt vote wade wage wait wake walk wall wand want ward warm warn warp wart wary wash wasp wave weak wear weed week weep weld well went wept were west what when whom wide wife wild will wind wine wing wink wipe wire wise wish with wolf wood wool word wore work worm worn wove wrap yard yarn yawn yeah year yell yoga yoke your zero zest zinc zone zoom',
    'listen silent enlist tinsel inlets inlet isle isles lens lent lest lien line lines lint list lite nest nets nine site silt sine slit snit ties tile tiles tins tine tens sent',
    'tone tones stone notes onset note team mate meat tame star rats arts tars tsar care race acre evil vile live veil stop tops pots post spot opts trace crate react carte caret hearts earth hater heart hates haste master stream rescue secure thing night calm clam dusty study save vase angel angle glean below elbow bowel diet tide edit felt left garden danger gander large regal glare lager later alert least stale steal tales slate lemon melon lives veils evils miles smile slime ocean canoe salon loans sauce cause skate stake steak takes snake sneak spare pears reaps spear parse state taste steam meats mates teams tides edits unite untie waste sweat beard bread bared acres cares races scare crest traces cartes master tames mates teams earl real'
  ].join(' ');

  const WORD_LONG = [
    'ability account achieve address airport already ancient another arrival article balance because believe between brother cabinet capital captain careful central certain chamber chapter charity chicken circuit classes climate collect college command comment company compare complex concept concern concert conduct confirm connect contact contain content control council country courage created culture current curtain dealing decided defence deliver deposit derived despite digital display dispute distant diverse drawing earlier eastern economy edition educate element embrace emerged emotion enabled endless enhance evening exactly examine example excited exclude exhibit expense explain explore express extreme factory failure fashion feature federal feeling finance finding fishing fitness foreign forever formula fortune forward freedom further gallery general genetic genuine growing habitat happily harmony healthy hearing heavily helping herself history holiday horizon housing however hundred husband illegal imagine improve include initial instead journey justice kitchen largely leading liberal library license limited machine manager mandate married massive maximum measure medical meeting mention message million mineral minimum mission mistake mixture monitor morning musical mystery natural neither network neutral notable nothing obvious offence officer ongoing opening operate opinion organic outdoor overall parking partial partner passage patient pattern penalty pending pension percent perfect perhaps picture plastic playing popular portion poverty precise predict premier prepare present prevent primary printer private problem proceed process produce product profile program project promote propose protect protein provide publish purpose qualify quality quarter quickly radical reading reality realize receipt receive recover reflect regular related release remains removal replace request require reserve resolve respect respond restore results retired revenue reverse running satisfy science section segment serious service session setting several shortly silence similar sitting skilled society soldier speaker special sponsor station storage strange stretch student subject success suggest summary support suppose surface surgery teacher testing tonight totally towards traffic trouble winning working writing',
    'absolute abstract academic accident accurate activity addition adequate advanced aircraft alliance announce annually anything apparent approach approval argument artistic assembly assigned attitude audience aviation bacteria balanced bathroom birthday boundary brilliant building business calendar campaign category celebrate ceremony champion chemical children circular civilian classical clinical clothing colleague colonial commerce committee community complaint component computer conclude concrete conflict congress consider constant consumer continue contract contrast corporate creative criminal critical cultural customer database decision decrease describe detailed dialogue diameter directly director disabled disaster discount discover distance distinct district division document domestic dominant dramatic drinking driveway duration'
  ].join(' ');

  const ALL_WORDS = WORD_SOURCE + ' ' + WORD_EXTRA + ' ' + WORD_LONG;
  const DICT_LIST = (function () {
    const seen = new Set();
    ALL_WORDS.split(/\s+/).forEach((w) => {
      const t = String(w).toLowerCase().replace(/[^a-z]/g, '');
      if (t.length >= 2 && t.length <= 9) seen.add(t);
    });
    return Array.from(seen).sort();
  })();
  const DICT_SET = new Set(DICT_LIST);
  const DICT_MIN = DICT_LIST.reduce((a, w) => Math.min(a, w.length), 9);
  const DICT_MAX = DICT_LIST.reduce((a, w) => Math.max(a, w.length), 2);
  const PREFIX_SET = (function () {
    const s = new Set();
    DICT_LIST.forEach((w) => {
      for (let i = 1; i <= w.length; i += 1) s.add(w.slice(0, i));
    });
    return s;
  })();

  const countLetters = (s) => {
    const c = Object.create(null);
    String(s).split('').forEach((ch) => { c[ch] = (c[ch] || 0) + 1; });
    return c;
  };
  const arrangementCount = (letters) => {
    const n = letters.length;
    if (!n) return 0;
    let total = 1;
    for (let i = 2; i <= n; i += 1) total *= i;
    const counts = countLetters(letters);
    Object.keys(counts).forEach((k) => {
      for (let i = 2; i <= counts[k]; i += 1) total /= i;
    });
    return Math.round(total);
  };

  const anagramSearch = (letters, minLen, nodeCap) => {
    const counts = countLetters(letters);
    const found = new Set();
    let nodes = 0;
    let pruned = 0;
    let capped = false;
    const walk = (prefix) => {
      if (prefix.length >= minLen && DICT_SET.has(prefix)) found.add(prefix);
      if (prefix.length >= letters.length) return;
      const tried = new Set();
      const keys = Object.keys(counts);
      for (let i = 0; i < keys.length; i += 1) {
        const ch = keys[i];
        if (!counts[ch] || tried.has(ch)) continue;
        tried.add(ch);
        const next = prefix + ch;
        if (!PREFIX_SET.has(next)) { pruned += 1; continue; }
        counts[ch] -= 1;
        nodes += 1;
        if (nodes > nodeCap) { capped = true; counts[ch] += 1; return; }
        walk(next);
        counts[ch] += 1;
        if (capped) return;
      }
    };
    walk('');
    return { found: Array.from(found), nodes, pruned, capped };
  };

  add({
    id: 'anagram-generator',
    group: G,
    name: 'Anagram Generator',
    desc: 'Finds dictionary anagrams and smaller words that can be built from the letters you enter.',
    fields: [
      { k: 'letters', l: 'Letters to rearrange', t: 'text', v: 'listen' },
      { k: 'minLen', l: 'Shortest word to list', t: 'number', v: 3, step: 1 },
      { k: 'combos', l: 'Word combinations', t: 'select', v: 'Two-word combinations', opts: ['Two-word combinations', 'Single words only'] },
      { k: 'limit', l: 'Maximum words to list', t: 'number', v: 36, step: 1 }
    ],
    run: (vals) => {
      const rawLetters = S(vals.letters, 'listen');
      const letters = rawLetters.toLowerCase().replace(/[^a-z]/g, '');
      const minLen = clamp(Math.round(N(vals.minLen, 3)), 2, 9);
      const maxList = clamp(Math.round(N(vals.limit, 36)), 5, 200);
      const wantCombos = S(vals.combos, 'Two-word combinations').indexOf('Two') === 0;
      const out = [];
      out.push('ANAGRAM GENERATOR');
      out.push(rule('=', 46));
      if (!letters) {
        return [
          'ANAGRAM GENERATOR',
          rule('=', 46),
          'No letters were supplied, so there is nothing to rearrange.',
          'Type between 2 and 12 letters, for example "listen", then run again.',
          'Dictionary size held in this tool: ' + fmt(DICT_LIST.length, 0) + ' English words.'
        ].join('\n');
      }
      const use = letters.slice(0, 12);
      const arr = arrangementCount(use);
      const distinct = Object.keys(countLetters(use)).length;
      out.push('Input letters : ' + rawLetters.trim());
      out.push('Usable letters: ' + use + ' (' + fmt(use.length, 0) + ' letters, ' + fmt(distinct, 0) + ' distinct)');
      out.push('Sorted key    : ' + sortedKey(use));
      out.push('Distinct full-length arrangements: ' + fmt(arr, 0));
      if (letters.length > 12) out.push('Note: only the first 12 letters were used to keep the search fast.');
      const search = anagramSearch(use, Math.min(minLen, use.length), 120000);
      const all = search.found.slice().sort((a, b) => (a.length - b.length) || a.localeCompare(b));
      const exact = all.filter((w) => w.length === use.length);
      const shorter = all.filter((w) => w.length < use.length);
      out.push('Search branches explored: ' + fmt(search.nodes, 0) + ' | dead prefixes pruned: ' + fmt(search.pruned, 0) + (search.capped ? ' | stopped at safety cap' : ''));
      out.push('');
      out.push('EXACT ANAGRAMS (' + fmt(use.length, 0) + ' letters)');
      out.push(rule('-', 46));
      if (exact.length) {
        exact.slice(0, maxList).forEach((w, i) => out.push(' ' + padL(fmt(i + 1, 0), 2) + '. ' + w));
        if (exact.length > maxList) out.push(' ... and ' + fmt(exact.length - maxList, 0) + ' more');
      } else {
        out.push(' No dictionary word uses every letter. Try 1-2 different letters.');
      }
      out.push('');
      out.push('SHORTER WORDS FROM THESE LETTERS (min ' + fmt(minLen, 0) + ')');
      out.push(rule('-', 46));
      if (shorter.length) {
        const byLen = {};
        shorter.forEach((w) => { (byLen[w.length] = byLen[w.length] || []).push(w); });
        const lens = Object.keys(byLen).map((x) => parseInt(x, 10)).sort((a, b) => a - b);
        const room = Math.max(2, Math.floor(maxList / Math.max(1, lens.length)));
        lens.forEach((len) => {
          const group = byLen[len];
          const show = group.slice(0, room);
          out.push(' ' + padL(fmt(len, 0), 2) + ' letters (' + fmt(group.length, 0) + '): ' + show.join(', ') + (group.length > show.length ? ', ...' : ''));
        });
      } else {
        out.push(' No shorter dictionary words were found from this letter set.');
      }
      if (wantCombos) {
        out.push('');
        out.push('TWO-WORD COMBINATIONS (must use every letter once)');
        out.push(rule('-', 46));
        const pool = all.filter((w) => w.length >= 2).sort((a, b) => (b.length - a.length) || a.localeCompare(b));
        const target = countLetters(use);
        const combos = [];
        for (let i = 0; i < pool.length && combos.length < 12; i += 1) {
          for (let j = i; j < pool.length && combos.length < 12; j += 1) {
            const a = pool[i];
            const b = pool[j];
            if (a.length + b.length !== use.length) continue;
            const merged = Object.assign(Object.create(null), countLetters(a));
            Object.keys(countLetters(b)).forEach((k) => { merged[k] = (merged[k] || 0) + countLetters(b)[k]; });
            const keys = Object.keys(target);
            let ok = keys.length === Object.keys(merged).length;
            for (let x = 0; ok && x < keys.length; x += 1) {
              if ((merged[keys[x]] || 0) !== target[keys[x]]) ok = false;
            }
            if (ok) combos.push(a + ' + ' + b);
          }
        }
        if (combos.length) combos.forEach((c, i) => out.push(' ' + padL(fmt(i + 1, 0), 2) + '. ' + c));
        else out.push(' No two-word split of this letter set is in the word list.');
      }
      out.push('');
      out.push('Dictionary: ' + fmt(DICT_LIST.length, 0) + ' common English words, ' + fmt(DICT_MIN, 0) + '-' + fmt(DICT_MAX, 0) + ' letters.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ *
   * Backronym generator                                                 *
   * ------------------------------------------------------------------ */
  const BR_CORE = {
    A: ['Achieve', 'Agile', 'Advance', 'Anchor'],
    B: ['Bright', 'Bold', 'Build', 'Balance'],
    C: ['Create', 'Clear', 'Core', 'Craft'],
    D: ['Direct', 'Dynamic', 'Design', 'Drive'],
    E: ['Engage', 'Efficient', 'Elevate', 'Explore'],
    F: ['Fast', 'Focus', 'Future', 'Frame'],
    G: ['Great', 'Grow', 'Global', 'Guide'],
    H: ['Helpful', 'Honest', 'High', 'Harness'],
    I: ['Innovate', 'Insight', 'Improve', 'Include'],
    J: ['Joint', 'Just', 'Joyful', 'Journey'],
    K: ['Key', 'Keen', 'Knowledge', 'Keep'],
    L: ['Learn', 'Light', 'Lead', 'Launch'],
    M: ['Modern', 'Manage', 'Motion', 'Master'],
    N: ['New', 'Natural', 'Navigate', 'Notice'],
    O: ['Open', 'Optimize', 'Original', 'Own'],
    P: ['Precise', 'Power', 'Plan', 'Purpose'],
    Q: ['Quick', 'Quality', 'Quiet', 'Query'],
    R: ['Rapid', 'Reliable', 'Reach', 'Refine'],
    S: ['Smart', 'Simple', 'Scale', 'Spark'],
    T: ['Team', 'Trust', 'Transform', 'Target'],
    U: ['Useful', 'Unified', 'Unlock', 'Understand'],
    V: ['Value', 'Verify', 'Vital', 'Vision'],
    W: ['Work', 'Wide', 'Win', 'Wonder'],
    X: ['eXact', 'eXplore', 'Xenial', 'X-ray'],
    Y: ['Young', 'Yield', 'Yearly', 'Yes'],
    Z: ['Zero', 'Zeal', 'Zone', 'Zest']
  };
  const BR_THEME_SOURCE = {
    Motivational: 'Aspire Believe Courage Dream Energy Focus Grow Hope Inspire Joy Kind Lead Motivate Never Overcome Persist Quest Rise Strength Thrive Unique Victory Win eXcel Yes Zeal',
    Technology: 'Algorithm Bandwidth Cache Debug Encrypt Function Gateway Hash Interface JSON Kernel Latency Module Network Object Protocol Query Runtime Server Token Upload Virtual Web XML Yield Zero',
    Business: 'Assets Brand Capital Demand Equity Forecast Growth Hiring Invoice Journey KPI Ledger Margin Niche Offer Profit Quota Revenue Sales Target Upsell Value Workflow eXpand Yield Zoning',
    Science: 'Atom Biology Carbon Data Electron Force Gravity Hypothesis Ion Joule Kelvin Laser Mass Neutron Orbit Photon Quark Radian Spectrum Theory Unify Velocity Wave X-ray Yield Zone',
    Fun: 'Awesome Banana Chaos Doodle Epic Fizz Giggle Hype Ice Jelly Kazoo Laugh Meme Noodle Oops Party Quirky Rainbow Snack Taco Unicorn Vibe Waffle Xylophone Yay Zombie'
  };
  const BR_THEME_EXTRA = {
    Motivational: 'Action Attitude Balance Brave Calm Challenge Change Confidence Curious Discipline Effort Empower Endurance Faith Fearless Generous Grit Habit Heart Hope Imagination Improve Journey Kindness Mindset Momentum Optimism Passion Patience Practice Progress Purpose Resilient Smile Success Try Value Vision Willpower',
    Technology: 'Access Backup Byte Cloud Compiler Container Data Device Driver Engine File Framework Hardware Host Internet Java Keyboard Language Memory Node Operating Package Platform Processor Program Request Response Router Security Socket Stack Storage System Thread Transaction Virtual Wide Web XML',
    Business: 'Account Budget Client Contract Customer Delivery Department Estimate Finance Goal Idea Income Investor Launch Leadership Liability Logistics Market Meeting Metrics Operations Partner Payment Pipeline Planning Product Project Proposal Report Resource Retail Strategy Supplier Transaction Vendor Warehouse',
    Science: 'Analysis Balance Calculation Discovery Element Experiment Fact Formula Geometry Inquiry Investigation Knowledge Laboratory Measurement Method Observation Physics Question Research Result Sample Science Test Understanding Validation Variable Wavelength X-ray Yield Zoology',
    Fun: 'Adventure Balloon Bubbles Carnival Chuckle Comic Confetti Cookies Dance Emoji Giggle Goofy Happy Hooray Joke Jolly Karaoke Laughter Lucky Marshmallow Nonsense Party Popcorn Puzzle Ribbon Silly Snicker Socks Sprinkle Surprise Tickle Treat Wiggly Wobble Yummy Zebra'
  };
  const initialOf = (w) => {
    const s = String(w);
    const m = s.match(/[A-Z]/);
    if (m) return m[0];
    return s.charAt(0).toUpperCase();
  };
  const indexWords = (words) => {
    const map = Object.create(null);
    words.forEach((w) => {
      const k = initialOf(w);
      (map[k] = map[k] || []).push(w);
    });
    return map;
  };
  const BR_CORE_IDX = indexWords([].concat.apply([], Object.keys(BR_CORE).map((k) => BR_CORE[k])));
  const BR_THEME_IDX = {};
  Object.keys(BR_THEME_SOURCE).forEach((t) => {
    const words = BR_THEME_SOURCE[t].split(/\s+/).concat((BR_THEME_EXTRA[t] || '').split(/\s+/).filter(Boolean));
    BR_THEME_IDX[t] = indexWords(words);
  });
  const brPool = (theme, letter) => {
    const seen = Object.create(null);
    const pool = [];
    const addAll = (arr) => {
      (arr || []).forEach((w) => {
        const k = String(w).toLowerCase();
        if (seen[k]) return;
        seen[k] = true;
        pool.push(w);
      });
    };
    const themed = BR_THEME_IDX[theme] ? BR_THEME_IDX[theme][letter] : null;
    addAll(themed);
    addAll((BR_CORE_IDX[letter] || []).slice(0, 1));
    if (!pool.length) pool.push(letter + ' Factor');
    return pool;
  };
  const syllablesOf = (w) => {
    const t = String(w).toLowerCase().replace(/[^a-z]/g, '');
    if (!t) return 0;
    const groups = t.match(/[aeiouy]+/g);
    let n = groups ? groups.length : 1;
    if (/[^aeiouy]e$/.test(t) && n > 1) n -= 1;
    return Math.max(1, n);
  };
  const titleWord = (w, style) => {
    const s = String(w);
    if (style === 'Upper case') return s.toUpperCase();
    if (style === 'Sentence case') return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
    return s.charAt(0).toUpperCase() + s.slice(1);
  };

  add({
    id: 'backronym-generator',
    group: G,
    name: 'Backronym Generator',
    desc: 'Turns an acronym into several themed phrases, letter by letter, with memory and pronunciation scores.',
    fields: [
      { k: 'acronym', l: 'Acronym or name', t: 'text', v: 'NASA' },
      { k: 'theme', l: 'Theme', t: 'select', v: 'Science', opts: ['Science', 'Technology', 'Business', 'Motivational', 'Fun'] },
      { k: 'count', l: 'Candidates to show', t: 'number', v: 4, step: 1 },
      { k: 'style', l: 'Letter style', t: 'select', v: 'Title Case', opts: ['Title Case', 'Sentence case', 'Upper case'] },
      { k: 'pins', l: 'Pin words per letter (LETTER = word, one per line)', t: 'textarea', v: 'N = Navigate', rows: 2 }
    ],
    run: (vals) => {
      const src = S(vals.acronym, 'NASA').toUpperCase().replace(/[^A-Z ]/g, '');
      const letters = src.replace(/\s+/g, '');
      const theme = BR_THEME_IDX[S(vals.theme, 'Science')] ? S(vals.theme, 'Science') : 'Science';
      const want = clamp(Math.round(N(vals.count, 4)), 1, 8);
      const style = S(vals.style, 'Title Case');
      const out = [];
      out.push('BACKRONYM GENERATOR');
      out.push(rule('=', 46));
      if (!letters) {
        return [
          'BACKRONYM GENERATOR',
          rule('=', 46),
          'No usable letters were entered.',
          'Type an acronym such as NASA, TEAM or your own initials, then run again.',
          'Themes available: ' + Object.keys(BR_THEME_SOURCE).join(', ') + '.'
        ].join('\n');
      }
      const pins = Object.create(null);
      toLines(S(vals.pins, '')).forEach((line) => {
        const m = String(line).match(/^\s*([A-Za-z])\s*(?:=|:|-)\s*([A-Za-z][A-Za-z' -]*)\s*$/);
        if (m) pins[m[1].toUpperCase()] = m[2].trim();
      });
      out.push('Acronym : ' + letters + '  (' + fmt(letters.length, 0) + ' letters)');
      out.push('Theme   : ' + theme);
      out.push('Pinned  : ' + (Object.keys(pins).length ? Object.keys(pins).sort().map((k) => k + ' = ' + pins[k]).join(', ') : 'none'));
      out.push('Word pools: ' + fmt(Object.keys(BR_CORE).length, 0) + ' letter slots of core words, 5 themed pools and their extra vocabulary.');
      out.push('');
      const used = [];
      const seenPhrases = Object.create(null);
      let variant = 0;
      let guard = 0;
      while (used.length < want && variant < want * 8 + 8 && guard < 500) {
        guard += 1;
        const words = [];
        for (let i = 0; i < letters.length; i += 1) {
          const ch = letters.charAt(i);
          if (pins[ch]) { words.push(pins[ch]); continue; }
          const pool = brPool(theme, ch);
          const pick = pool[(i * 3 + variant) % pool.length];
          words.push(pick);
        }
        const phrase = words.map((w) => titleWord(w, style)).join(' ');
        variant += 1;
        if (seenPhrases[phrase.toLowerCase()]) continue;
        seenPhrases[phrase.toLowerCase()] = true;
        const syl = words.reduce((a, w) => a + syllablesOf(w), 0);
        const avgLen = safeDiv(words.reduce((a, w) => a + String(w).length, 0), words.length, 0);
        const repeated = words.filter((w, i) => words.indexOf(w) !== i).length;
        let memorable = 52 + clamp(Math.round((9 - avgLen) * 4), -12, 16) + clamp(letters.length * 2, 0, 12) - repeated * 9;
        memorable = clamp(memorable, 8, 97);
        const vowels = (letters.match(/[AEIOU]/g) || []).length;
        const vowelRatio = safeDiv(vowels, letters.length, 0);
        let run = 0;
        let worst = 0;
        letters.split('').forEach((ch) => {
          if (/[AEIOU]/.test(ch)) run = 0;
          else { run += 1; worst = Math.max(worst, run); }
        });
        let sayable = 40 + Math.round(vowelRatio * 46) - Math.max(0, worst - 2) * 9 + (vowels ? 6 : -14);
        sayable = clamp(sayable, 6, 98);
        out.push(fmt(used.length + 1, 0) + '. ' + phrase);
        out.push('   Letters : ' + words.map((w, i) => letters.charAt(i) + ' = ' + w).join(' | '));
        out.push('   Length  : ' + fmt(words.length, 0) + ' words, ' + fmt(avgLen, 1) + ' letters average, ' + fmt(syl, 0) + ' syllables');
        out.push('   Scores  : memorability ' + fmt(memorable, 0) + '/100, pronouncing "' + letters + '" ' + fmt(sayable, 0) + '/100');
        used.push(phrase);
      }
      if (!used.length) out.push(' No phrase could be built from the letters given.');
      if (used.length < want) out.push(' Only ' + fmt(used.length, 0) + ' distinct phrase(s) were possible from these word pools.');
      out.push('');
      out.push('NOTES');
      out.push(rule('-', 46));
      out.push(' Scores are simple heuristics: word length, repeated words, vowel share and consonant runs.');
      out.push(' Each letter slot draws from its themed words first, then from general words when the theme is thin.');
      out.push(' Candidates differ because every slot rotates through its pool as the candidate number rises.');
      if (Object.keys(pins).length) out.push(' Pinned letters stay fixed in all candidates; unpinned letters rotate.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ *
   * Break lines by character count                                      *
   * ------------------------------------------------------------------ */
  const wrapParagraph = (para, width, mode, trimLines) => {
    const text = trimLines ? para.replace(/^\s+|\s+$/g, '') : para;
    const lines = [];
    if (!text) { lines.push(''); return lines; }
    if (mode === 'hard') {
      for (let i = 0; i < text.length; i += width) lines.push(text.slice(i, i + width));
      return lines;
    }
    const words = text.split(/\s+/).filter((w) => w.length > 0);
    let current = '';
    words.forEach((w) => {
      if (w.length > width) {
        if (current) { lines.push(current); current = ''; }
        for (let i = 0; i < w.length; i += width) {
          const piece = w.slice(i, i + width);
          if (i + width < w.length) lines.push(piece);
          else current = piece;
        }
        return;
      }
      if (!current) current = w;
      else if (current.length + 1 + w.length <= width) current += ' ' + w;
      else { lines.push(current); current = w; }
    });
    if (current) lines.push(current);
    return lines.length ? lines : [''];
  };

  add({
    id: 'break-line-by-characters',
    group: G,
    name: 'Break Line by Characters',
    desc: 'Wraps or hard-cuts text at a fixed character width, line by line.',
    fields: [
      { k: 'text', l: 'Text to break', t: 'textarea', v: 'SplitCraft Studio keeps every text tool in the browser, so pasted notes, code samples and long paragraphs can be reshaped without uploading a single file.', rows: 5 },
      { k: 'width', l: 'Characters per line', t: 'number', v: 40, step: 1 },
      { k: 'mode', l: 'Break mode', t: 'select', v: 'Word wrap (keep words whole)', opts: ['Word wrap (keep words whole)', 'Hard cut at width'] },
      { k: 'trim', l: 'Trim line edges first', t: 'select', v: 'Yes', opts: ['Yes', 'No'] }
    ],
    run: (vals) => {
      const text = S(vals.text, 'The quick brown fox jumps over the lazy dog and keeps on running through the meadow.');
      const width = clamp(Math.round(N(vals.width, 40)), 4, 400);
      const mode = S(vals.mode, 'Word wrap').toLowerCase().indexOf('hard') === 0 ? 'hard' : 'word';
      const trim = bool(S(vals.trim, 'Yes'));
      const paragraphs = String(text).replace(/\r\n?/g, '\n').split('\n');
      const result = [];
      paragraphs.forEach((p) => {
        wrapParagraph(p, width, mode, trim).forEach((l) => result.push(l));
      });
      const longest = result.reduce((a, l) => Math.max(a, l.length), 0);
      const over = result.filter((l) => l.length > width).length;
      const out = [];
      out.push('BREAK LINE BY CHARACTERS');
      out.push(rule('=', 46));
      out.push('Width      : ' + fmt(width, 0) + ' characters per line');
      out.push('Mode       : ' + (mode === 'hard' ? 'hard cut (words may be split)' : 'word wrap (whole words kept when possible)'));
      out.push('Input      : ' + fmt(String(text).length, 0) + ' characters, ' + fmt(paragraphs.length, 0) + ' input line(s)');
      out.push('Output     : ' + fmt(result.length, 0) + ' line(s), longest ' + fmt(longest, 0) + ' characters');
      if (over) out.push('Lines still over the limit: ' + fmt(over, 0) + ' (single words longer than the width).');
      out.push('');
      out.push('WRAPPED TEXT');
      out.push(rule('-', 46));
      out.push('....|....1....|....2....|....3....|....4....| (ruler, 5-character ticks)');
      result.forEach((l, i) => out.push(padL(fmt(i + 1, 0), 3) + ' | ' + l));
      out.push('');
      out.push('Line-by-line lengths: ' + result.slice(0, 40).map((l) => fmt(l.length, 0)).join(', ') + (result.length > 40 ? ', ...' : ''));
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ *
   * Compare two strings                                                 *
   * ------------------------------------------------------------------ */
  const levenshtein = (a, b) => {
    const A = String(a);
    const B = String(b);
    if (A === B) return 0;
    if (!A.length) return B.length;
    if (!B.length) return A.length;
    let prev = new Array(B.length + 1);
    let cur = new Array(B.length + 1);
    for (let j = 0; j <= B.length; j += 1) prev[j] = j;
    for (let i = 1; i <= A.length; i += 1) {
      cur[0] = i;
      const ca = A.charCodeAt(i - 1);
      for (let j = 1; j <= B.length; j += 1) {
        const cost = ca === B.charCodeAt(j - 1) ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      }
      const tmp = prev;
      prev = cur;
      cur = tmp;
    }
    return prev[B.length];
  };

  add({
    id: 'compare-two-strings',
    group: G,
    name: 'Compare Two Strings',
    desc: 'Shows where two texts differ, with edit distance, similarity and a character-by-character map.',
    fields: [
      { k: 'a', l: 'First text', t: 'textarea', v: 'SplitCraft Studio runs text tools in the browser.', rows: 3 },
      { k: 'b', l: 'Second text', t: 'textarea', v: 'SplitCraft Studio runs text tools inside your browser!', rows: 3 },
      { k: 'mode', l: 'Report style', t: 'select', v: 'Summary and character map', opts: ['Summary and character map', 'Side-by-side chunks', 'Difference list only'] },
      { k: 'ignoreCase', l: 'Ignore letter case', t: 'select', v: 'No', opts: ['No', 'Yes'] },
      { k: 'ignoreSpace', l: 'Ignore whitespace runs', t: 'select', v: 'No', opts: ['No', 'Yes'] }
    ],
    run: (vals) => {
      let a = S(vals.a, 'first string');
      let b = S(vals.b, 'second string');
      const mode = S(vals.mode, 'Summary and character map');
      const ic = bool(S(vals.ignoreCase, 'No'));
      const iw = bool(S(vals.ignoreSpace, 'No'));
      const norm = (s) => {
        let t = s;
        if (iw) t = t.replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
        if (ic) t = t.toLowerCase();
        return t;
      };
      const A = norm(a);
      const B = norm(b);
      const dist = levenshtein(A, B);
      const longest = Math.max(A.length, B.length);
      const similarity = longest === 0 ? 100 : (1 - safeDiv(dist, longest, 1)) * 100;
      const prefix = (() => {
        const n = Math.min(A.length, B.length);
        let i = 0;
        while (i < n && A.charAt(i) === B.charAt(i)) i += 1;
        return i;
      })();
      const suffix = (() => {
        let i = 0;
        while (i < A.length - prefix && i < B.length - prefix && A.charAt(A.length - 1 - i) === B.charAt(B.length - 1 - i)) i += 1;
        return i;
      })();
      const out = [];
      out.push('COMPARE TWO STRINGS');
      out.push(rule('=', 46));
      out.push('Lengths        : first ' + fmt(a.length, 0) + ' chars, second ' + fmt(b.length, 0) + ' chars, difference ' + fmt(b.length - a.length, 0));
      out.push('Options        : ignore case ' + (ic ? 'on' : 'off') + ', ignore whitespace ' + (iw ? 'on' : 'off'));
      out.push('Levenshtein    : ' + fmt(dist, 0) + ' edit(s) needed');
      out.push('Similarity     : ' + fmt(similarity, 2) + '%');
      out.push('Shared prefix  : ' + fmt(prefix, 0) + ' chars  |  shared suffix: ' + fmt(suffix, 0) + ' chars');
      out.push('Identical      : ' + (dist === 0 ? 'yes' : 'no'));
      const limit = 600;
      if (A.length > limit || B.length > limit) out.push('Note: the character map below covers the first ' + fmt(limit, 0) + ' characters only.');
      const mapA = A.slice(0, limit);
      const mapB = B.slice(0, limit);
      const markers = [];
      const diffs = [];
      const width = Math.max(mapA.length, mapB.length);
      for (let i = 0; i < width; i += 1) {
        const ca = i < mapA.length ? mapA.charAt(i) : '';
        const cb = i < mapB.length ? mapB.charAt(i) : '';
        if (ca === cb && ca !== '') markers.push('.');
        else {
          markers.push('^');
          diffs.push({ pos: i + 1, a: ca, b: cb });
        }
      }
      const showMap = mode.indexOf('Summary') === 0 && markers.indexOf('^') >= 0;
      if (showMap) {
        out.push('');
        out.push('CHARACTER MAP (dot = same, caret = different, top line index every 10)');
        out.push(rule('-', 46));
        const idx = [];
        for (let i = 0; i < width; i += 1) idx.push(i % 10 === 0 ? '|' : (i % 5 === 0 ? '+' : ' '));
        out.push('     ' + idx.join(''));
        out.push('  A: ' + mapA);
        out.push('  B: ' + mapB);
        out.push('     ' + markers.join(''));
      }
      if (mode.indexOf('Side-by-side') === 0) {
        out.push('');
        out.push('SIDE-BY-SIDE CHUNKS (40 characters each)');
        out.push(rule('-', 46));
        for (let i = 0; i < width && i < 400; i += 40) {
          out.push('A ' + padL(fmt(i + 1, 0), 4) + ' |' + padR(mapA.slice(i, i + 40), 40) + '|');
          out.push('B ' + padL(fmt(i + 1, 0), 4) + ' |' + padR(mapB.slice(i, i + 40), 40) + '|');
          out.push('');
        }
      }
      out.push('');
      out.push('DIFFERENCES (first 20)');
      out.push(rule('-', 46));
      if (!diffs.length) {
        out.push(' No character differences in the compared range.');
      } else {
        diffs.slice(0, 20).forEach((d) => {
          const left = d.a === '' ? '(none)' : (d.a === ' ' ? '(space)' : d.a);
          const right = d.b === '' ? '(none)' : (d.b === ' ' ? '(space)' : d.b);
          out.push(' position ' + padL(fmt(d.pos, 0), 4) + ': first "' + left + '" vs second "' + right + '"');
        });
        if (diffs.length > 20) out.push(' ... ' + fmt(diffs.length - 20, 0) + ' more position(s) listed in the character map.');
      }
      out.push('');
      out.push('Total differing positions: ' + fmt(diffs.length, 0) + ' of ' + fmt(width, 0) + ' compared.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ *
   * Invisible text generator                                            *
   * ------------------------------------------------------------------ */
  const INVISIBLES = [
    { key: 'Hangul Filler', cp: 'U+3164', n: 12644, kind: 'occupies width' },
    { key: 'Braille Pattern Blank', cp: 'U+2800', n: 10240, kind: 'occupies width' },
    { key: 'Zero Width Space', cp: 'U+200B', n: 8203, kind: 'no width' },
    { key: 'Zero Width Non-Joiner', cp: 'U+200C', n: 8204, kind: 'no width' },
    { key: 'Zero Width Joiner', cp: 'U+200D', n: 8205, kind: 'no width' },
    { key: 'Word Joiner', cp: 'U+2060', n: 8288, kind: 'no width' },
    { key: 'Figure Space', cp: 'U+2007', n: 8199, kind: 'digit width' },
    { key: 'En Quad', cp: 'U+2000', n: 8192, kind: 'en width' },
    { key: 'Ideographic Space', cp: 'U+3000', n: 12288, kind: 'wide space' },
    { key: 'Combining Grapheme Joiner', cp: 'U+034F', n: 847, kind: 'combining mark' }
  ];
  const utf8Length = (s) => {
    let bytes = 0;
    const t = String(s);
    for (let i = 0; i < t.length; i += 1) {
      const c = t.charCodeAt(i);
      if (c < 0x80) bytes += 1;
      else if (c < 0x800) bytes += 2;
      else if (c >= 0xd800 && c <= 0xdbff) { bytes += 4; i += 1; }
      else bytes += 3;
    }
    return bytes;
  };

  add({
    id: 'invisible-text-generator',
    group: G,
    name: 'Invisible Text Generator',
    desc: 'Builds blank-looking strings from named Unicode characters and shows each exact codepoint.',
    fields: [
      { k: 'char', l: 'Invisible character', t: 'select', v: 'Hangul Filler (U+3164)', opts: INVISIBLES.map((x) => x.key + ' (' + x.cp + ')') },
      { k: 'count', l: 'How many characters', t: 'number', v: 8, step: 1 },
      { k: 'mix', l: 'Sequence', t: 'select', v: 'Single repeated character', opts: ['Single repeated character', 'Rotating mix of invisibles'] }
    ],
    run: (vals) => {
      const label = S(vals.char, 'Hangul Filler (U+3164)');
      const chosen = INVISIBLES.filter((x) => label.indexOf(x.cp) >= 0)[0] || INVISIBLES[0];
      const count = clamp(Math.round(N(vals.count, 8)), 1, 500);
      const mix = S(vals.mix, 'Single repeated character').indexOf('Rotating') === 0;
      let payload = '';
      const used = [];
      for (let i = 0; i < count; i += 1) {
        const item = mix ? INVISIBLES[i % INVISIBLES.length] : chosen;
        payload += String.fromCharCode(item.n);
        used.push(item);
      }
      const out = [];
      out.push('INVISIBLE TEXT GENERATOR');
      out.push(rule('=', 46));
      out.push('Character : ' + chosen.key + '  (' + chosen.cp + ', decimal ' + fmt(chosen.n, 0) + ', ' + chosen.kind + ')');
      out.push('Length    : ' + fmt(count, 0) + ' character(s), ' + fmt(payload.length, 0) + ' UTF-16 units, ' + fmt(utf8Length(payload), 0) + ' bytes in UTF-8');
      out.push('');
      out.push('STRING (shown between markers; the inside is blank on purpose)');
      out.push(rule('-', 46));
      out.push('[' + payload + ']');
      out.push('');
      out.push('CHARACTER DETAIL');
      out.push(rule('-', 46));
      if (mix) {
        const unique = [];
        used.forEach((u) => { if (unique.indexOf(u) < 0) unique.push(u); });
        unique.forEach((u) => out.push(' ' + u.cp + '  ' + padR(u.key, 28) + ' ' + u.kind));
        out.push(' Order: ' + used.slice(0, 24).map((u) => u.cp).join(' ') + (used.length > 24 ? ' ...' : ''));
      } else {
        out.push(' ' + chosen.cp + '  ' + chosen.key);
        out.push(' Repeats: ' + fmt(count, 0) + ' times, each a separate codepoint, no spaces or joiners inserted.');
      }
      out.push('');
      out.push('USING IT');
      out.push(rule('-', 46));
      out.push(' Copy the text between the square markers, not the markers themselves.');
      out.push(' Most chat apps keep Hangul Filler (U+3164) and Braille Blank (U+2800) as visible-width blanks.');
      out.push(' Zero-width characters can be stripped by some forms, so test in the destination field first.');
      out.push(' These characters carry no hidden message and no formatting.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ *
   * Line counter                                                        *
   * ------------------------------------------------------------------ */
  add({
    id: 'line-counter',
    group: G,
    name: 'Line Counter',
    desc: 'Counts lines, blank lines, unique lines, words, characters and sentences, with a numbered preview.',
    fields: [
      { k: 'text', l: 'Text to analyse', t: 'textarea', v: 'First line of the sample note.\n\nThird line follows a blank one.\nFirst line of the sample note.\nYet another line, with punctuation. And a second sentence!', rows: 6 },
      { k: 'preview', l: 'Numbered preview lines', t: 'number', v: 10, step: 1 },
      { k: 'dupes', l: 'Duplicate line detail', t: 'select', v: 'Show duplicates', opts: ['Show duplicates', 'Hide duplicates'] }
    ],
    run: (vals) => {
      const text = S(vals.text, 'sample text');
      const preview = clamp(Math.round(N(vals.preview, 10)), 0, 100);
      const showDupes = S(vals.dupes, 'Show duplicates').indexOf('Show') === 0;
      const lines = toLines(text);
      const nonEmpty = lines.filter((l) => l.trim() !== '');
      const blank = lines.length - nonEmpty.length;
      const trimmed = nonEmpty.map((l) => l.trim());
      const unique = new Set(trimmed);
      const words = nonEmpty.join(' ').split(/\s+/).filter(Boolean);
      const chars = text.length;
      const charsNoSpace = text.replace(/\s/g, '').length;
      const sentences = (text.match(/[^.!?]+[.!?]+/g) || []).length;
      const paragraphs = text.replace(/\r\n?/g, '\n').split(/\n\s*\n/).filter((p) => p.trim() !== '').length;
      const counts = Object.create(null);
      trimmed.forEach((l) => { counts[l] = (counts[l] || 0) + 1; });
      const dupes = Object.keys(counts).filter((k) => counts[k] > 1).sort((a, b) => counts[b] - counts[a]);
      const longest = lines.reduce((a, l) => (l.length > a.length ? l : a), '');
      const longestIdx = lines.indexOf(longest) + 1;
      const avgLen = safeDiv(nonEmpty.reduce((a, l) => a + l.length, 0), nonEmpty.length, 0);
      const out = [];
      out.push('LINE COUNTER');
      out.push(rule('=', 46));
      out.push('Total lines      : ' + fmt(lines.length, 0));
      out.push('Non-empty lines  : ' + fmt(nonEmpty.length, 0));
      out.push('Blank lines      : ' + fmt(blank, 0));
      out.push('Unique lines     : ' + fmt(unique.size, 0) + (dupes.length ? '  (' + fmt(dupes.length, 0) + ' repeated)' : ''));
      out.push('Words            : ' + fmt(words.length, 0));
      out.push('Characters       : ' + fmt(chars, 0) + ' (with spaces), ' + fmt(charsNoSpace, 0) + ' (without whitespace)');
      out.push('Sentences        : ' + fmt(sentences, 0));
      out.push('Paragraphs       : ' + fmt(paragraphs, 0));
      out.push('Average line     : ' + fmt(avgLen, 1) + ' characters per non-empty line');
      out.push('Longest line     : ' + fmt(longest.length, 0) + ' characters at line ' + fmt(longestIdx, 0));
      out.push('Line ending      : ' + (/\r\n/.test(text) ? 'CRLF' : 'LF'));
      out.push('');
      out.push('NUMBERED PREVIEW (first ' + fmt(preview, 0) + ' lines)');
      out.push(rule('-', 46));
      if (preview === 0) out.push(' Preview disabled.');
      else {
        lines.slice(0, preview).forEach((l, i) => {
          out.push(padL(fmt(i + 1, 0), 3) + ' | ' + (l === '' ? '(blank line)' : clip(l, 80)));
        });
        if (lines.length > preview) out.push(' ... ' + fmt(lines.length - preview, 0) + ' more line(s) not shown.');
      }
      if (showDupes) {
        out.push('');
        out.push('REPEATED LINES');
        out.push(rule('-', 46));
        if (!dupes.length) out.push(' Every non-empty line is unique.');
        else {
          dupes.slice(0, 12).forEach((d) => out.push(' ' + fmt(counts[d], 0) + ' x  ' + clip(d, 70)));
          if (dupes.length > 12) out.push(' ... ' + fmt(dupes.length - 12, 0) + ' more repeated line(s).');
        }
      }
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ *
   * Number extractor                                                    *
   * ------------------------------------------------------------------ */
  const NUMBER_RE = /[-+]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?:[eE][-+]?\d+)?/g;

  add({
    id: 'number-extractor',
    group: G,
    name: 'Number Extractor',
    desc: 'Pulls integers, decimals and scientific notation out of mixed text and summarises them.',
    fields: [
      { k: 'text', l: 'Text with numbers', t: 'textarea', v: 'Order 1084 shipped on 2026-11-04 for Rs 12,450.50 with 3.5 percent tax, later adjusted by 1.2e3 and a -45 credit.', rows: 4 },
      { k: 'kind', l: 'Number types', t: 'select', v: 'All numbers', opts: ['All numbers', 'Integers only', 'Decimals only', 'Scientific notation only'] },
      { k: 'dedupe', l: 'Duplicates', t: 'select', v: 'Remove duplicates', opts: ['Remove duplicates', 'Keep duplicates'] },
      { k: 'sort', l: 'Order', t: 'select', v: 'As found', opts: ['As found', 'Ascending', 'Descending'] }
    ],
    run: (vals) => {
      const text = S(vals.text, 'Sample 12 and 4.5 and 6e2');
      const kind = S(vals.kind, 'All numbers');
      const dedupe = S(vals.dedupe, 'Remove duplicates').indexOf('Remove') === 0;
      const sort = S(vals.sort, 'As found');
      const maskPatterns = [/\b\d{4}-\d{2}-\d{2}\b/g, /\b\d{1,2}[\/.]\d{1,2}[\/.]\d{2,4}\b/g, /\b\d{1,2}:\d{2}(?::\d{2})?\b/g];
      let work = String(text);
      let masked = 0;
      maskPatterns.forEach((re) => {
        work = work.replace(re, (m) => {
          masked += 1;
          return ' '.repeat(m.length);
        });
      });
      const raw = [];
      let guardScan = 0;
      let m;
      NUMBER_RE.lastIndex = 0;
      while ((m = NUMBER_RE.exec(work)) !== null && guardScan < 20000) {
        guardScan += 1;
        let token = m[0];
        const start = m.index;
        if (/^[-+]/.test(token) && start > 0 && /[A-Za-z0-9]/.test(work.charAt(start - 1))) {
          token = token.slice(1);
          NUMBER_RE.lastIndex = start + 1;
        }
        raw.push(token);
        if (m[0].length === 0) NUMBER_RE.lastIndex += 1;
      }
      const parsed = raw.map((r) => {
        const clean = r.replace(/,/g, '');
        const value = parseFloat(clean);
        const isSci = /[eE]/.test(clean);
        const isDec = !isSci && clean.indexOf('.') >= 0;
        const isInt = !isSci && !isDec;
        return { raw: r, clean: clean, value: value, isSci: isSci, isDec: isDec, isInt: isInt };
      }).filter((x) => Number.isFinite(x.value));
      let picked = parsed.filter((x) => {
        if (kind.indexOf('Integers') === 0) return x.isInt;
        if (kind.indexOf('Decimals') === 0) return x.isDec;
        if (kind.indexOf('Scientific') === 0) return x.isSci;
        return true;
      });
      const totalFound = picked.length;
      if (dedupe) {
        const seen = new Set();
        picked = picked.filter((x) => {
          if (seen.has(x.clean)) return false;
          seen.add(x.clean);
          return true;
        });
      }
      if (sort === 'Ascending') picked = picked.slice().sort((a, b) => a.value - b.value);
      else if (sort === 'Descending') picked = picked.slice().sort((a, b) => b.value - a.value);
      const out = [];
      out.push('NUMBER EXTRACTOR');
      out.push(rule('=', 46));
      out.push('Numbers matched  : ' + fmt(totalFound, 0) + '  (list shows ' + fmt(picked.length, 0) + ')');
      out.push('Filter           : ' + kind + ' | ' + (dedupe ? 'duplicates removed' : 'duplicates kept') + ' | order: ' + sort.toLowerCase());
      out.push('Dates and times  : ' + fmt(masked, 0) + ' masked so calendar dates are not split into loose numbers');
      const values = picked.map((x) => x.value);
      if (values.length) {
        const sum = values.reduce((a, b) => a + b, 0);
        const min = Math.min.apply(null, values);
        const max = Math.max.apply(null, values);
        const mean = safeDiv(sum, values.length, 0);
        const ints = picked.filter((x) => x.isInt).length;
        const decs = picked.filter((x) => x.isDec).length;
        const scis = picked.filter((x) => x.isSci).length;
        out.push('Integers / decimals / scientific : ' + fmt(ints, 0) + ' / ' + fmt(decs, 0) + ' / ' + fmt(scis, 0));
        out.push('Sum              : ' + fmt(sum, 6));
        out.push('Smallest         : ' + fmt(min, 6));
        out.push('Largest          : ' + fmt(max, 6));
        out.push('Average          : ' + fmt(mean, 6));
        out.push('Range            : ' + fmt(max - min, 6));
        out.push('Negative values  : ' + fmt(values.filter((x) => x < 0).length, 0));
      } else {
        out.push('Integers / decimals / scientific : 0 / 0 / 0');
        out.push('Sum, smallest, largest, average  : not available (no numbers matched)');
        out.push('Range, negative values           : not available');
      }
      out.push('');
      out.push('EXTRACTED NUMBERS');
      out.push(rule('-', 46));
      if (!picked.length) {
        out.push(' No numbers matched this filter.');
        out.push(' Try "All numbers", or check that the text really contains digits.');
      } else {
        picked.slice(0, 80).forEach((x, i) => {
          out.push(' ' + padL(fmt(i + 1, 0), 3) + '. ' + padR(x.raw, 12) + ' = ' + fmt(x.value, 6) + '  (' + (x.isSci ? 'scientific' : x.isDec ? 'decimal' : 'integer') + ')');
        });
        if (picked.length > 80) out.push(' ... ' + fmt(picked.length - 80, 0) + ' more number(s) not shown.');
        out.push('');
        out.push('Comma-joined for reuse:');
        out.push(picked.slice(0, 80).map((x) => x.clean).join(', '));
      }
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ *
   * Phone number extractor                                              *
   * ------------------------------------------------------------------ */
  const PHONE_RE = /(?:\+\d{1,3}[\s.\-]?)?(?:\(\d{1,4}\)[\s.\-]?)?\d{2,5}(?:[\s.\-]?\d{2,5}){1,5}/g;

  add({
    id: 'phone-number-extractor',
    group: G,
    name: 'Phone Number Extractor',
    desc: 'Finds phone numbers in text, checks their digit counts and normalises them for reuse.',
    fields: [
      { k: 'text', l: 'Text with phone numbers', t: 'textarea', v: 'Ring the studio on +91 98765 43210 or the landline 0141-2345678. The US desk is (415) 555-0132 and the backup mobile is 98290 11223. Invoiced on 2026-11-04.', rows: 4 },
      { k: 'normalise', l: 'Output format', t: 'select', v: 'Keep as found', opts: ['Keep as found', 'Digits only', 'Compact international style'] },
      { k: 'dedupe', l: 'Duplicates', t: 'select', v: 'Remove duplicates', opts: ['Remove duplicates', 'Keep duplicates'] },
      { k: 'minDigits', l: 'Minimum digits', t: 'number', v: 7, step: 1 }
    ],
    run: (vals) => {
      const text = S(vals.text, 'Call +91 98765 43210 for the studio.');
      const normalise = S(vals.normalise, 'Keep as found');
      const dedupe = S(vals.dedupe, 'Remove duplicates').indexOf('Remove') === 0;
      const minDigits = clamp(Math.round(N(vals.minDigits, 7)), 4, 15);
      const found = String(text).match(PHONE_RE) || [];
      const items = [];
      found.forEach((rawIn) => {
        let raw = String(rawIn).replace(/^[\s.\-]+|[\s.\-]+$/g, '');
        if (!raw) return;
        if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return;
        if (/^\d{1,2}[.\/]\d{1,2}[.\/]\d{2,4}$/.test(raw)) return;
        const digits = raw.replace(/\D/g, '');
        if (digits.length < minDigits || digits.length > 15) return;
        let style = 'national';
        if (/^\+/.test(raw)) style = 'international (+ prefix)';
        else if (/\(/.test(raw)) style = 'parenthesised area code';
        else if (digits.length === 10) style = 'ten-digit national';
        else if (/[\s.\-]/.test(raw)) style = 'grouped digits';
        items.push({ raw: raw, digits: digits, style: style });
      });
      const totalDigitsBefore = items.length;
      let list = items;
      if (dedupe) {
        const seen = new Set();
        list = items.filter((x) => {
          if (seen.has(x.digits)) return false;
          seen.add(x.digits);
          return true;
        });
      }
      const out = [];
      out.push('PHONE NUMBER EXTRACTOR');
      out.push(rule('=', 46));
      out.push('Candidates found : ' + fmt(totalDigitsBefore, 0));
      out.push('Shown            : ' + fmt(list.length, 0) + (dedupe ? '  (duplicates removed)' : ''));
      out.push('Digit limits     : ' + fmt(minDigits, 0) + ' to 15 digits, matching common national and international numbers');
      if (totalDigitsBefore !== list.length) out.push('Duplicates removed: ' + fmt(totalDigitsBefore - list.length, 0));
      out.push('');
      out.push('NUMBERS');
      out.push(rule('-', 46));
      if (!list.length) {
        out.push(' No phone numbers matched.');
        out.push(' Lower the minimum digit count to 4, or paste text that contains full numbers.');
      } else {
        list.slice(0, 60).forEach((x, i) => {
          let shown = x.raw;
          if (normalise.indexOf('Digits') === 0) shown = x.digits;
          if (normalise.indexOf('Compact') === 0) shown = /^\+/.test(x.raw) ? '+' + x.digits : '+' + x.digits;
          out.push(' ' + padL(fmt(i + 1, 0), 2) + '. ' + padR(shown, 22) + ' digits: ' + padL(fmt(x.digits.length, 0), 2) + '  (' + x.style + ')');
        });
        if (list.length > 60) out.push(' ... ' + fmt(list.length - 60, 0) + ' more number(s) not shown.');
      }
      out.push('');
      out.push('BREAKDOWN');
      out.push(rule('-', 46));
      const byStyle = Object.create(null);
      list.forEach((x) => { byStyle[x.style] = (byStyle[x.style] || 0) + 1; });
      const styles = Object.keys(byStyle).sort((a, b) => byStyle[b] - byStyle[a]);
      if (styles.length) styles.forEach((s) => out.push(' ' + padR(s, 26) + fmt(byStyle[s], 0)));
      else out.push(' No formats to summarise.');
      const lengths = {};
      list.forEach((x) => { lengths[x.digits.length] = (lengths[x.digits.length] || 0) + 1; });
      const lenKeys = Object.keys(lengths).sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
      out.push(' Digit counts: ' + (lenKeys.length ? lenKeys.map((k) => k + ' digits x' + fmt(lengths[k], 0)).join(', ') : 'none'));
      out.push('');
      out.push('REUSE');
      out.push(rule('-', 46));
      out.push(' Comma-joined digits: ' + (list.length ? list.map((x) => x.digits).join(', ') : 'none'));
      out.push(' Dates such as 2026-11-04 are skipped on purpose so they do not look like phone numbers.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ *
   * Remove leading and trailing spaces                                  *
   * ------------------------------------------------------------------ */
  add({
    id: 'remove-leading-trailing-spaces',
    group: G,
    name: 'Remove Leading Trailing Spaces',
    desc: 'Trims the start, the end, or both ends of every line, with a count of what changed.',
    fields: [
      { k: 'text', l: 'Lines to trim', t: 'textarea', v: '   indented with three spaces\nsecond line has trailing spaces   \n\t\ttab indented and tab ended\t\n   both ends trimmed here   ', rows: 6 },
      { k: 'leading', l: 'Leading whitespace', t: 'select', v: 'Trim leading', opts: ['Trim leading', 'Keep leading'] },
      { k: 'trailing', l: 'Trailing whitespace', t: 'select', v: 'Trim trailing', opts: ['Trim trailing', 'Keep trailing'] },
      { k: 'blanks', l: 'Blank lines', t: 'select', v: 'Keep blank lines', opts: ['Keep blank lines', 'Drop blank lines'] }
    ],
    run: (vals) => {
      const text = S(vals.text, '   padded line   ');
      const doLead = S(vals.leading, 'Trim leading').indexOf('Trim') === 0;
      const doTrail = S(vals.trailing, 'Trim trailing').indexOf('Trim') === 0;
      const dropBlanks = S(vals.blanks, 'Keep blank lines').indexOf('Drop') === 0;
      const source = toLines(text);
      let changedLines = 0;
      let removedChars = 0;
      let tabs = 0;
      const cleaned = source.map((line) => {
        let t = line;
        if (doLead) t = t.replace(/^[ \t\u00a0]+/, '');
        if (doTrail) t = t.replace(/[ \t\u00a0]+$/, '');
        removedChars += line.length - t.length;
        if (line.length !== t.length) changedLines += 1;
        if (/\t/.test(line)) tabs += 1;
        return t;
      });
      const result = dropBlanks ? cleaned.filter((l) => l !== '') : cleaned;
      const dropped = cleaned.length - result.length;
      const out = [];
      out.push('REMOVE LEADING TRAILING SPACES');
      out.push(rule('=', 46));
      out.push('Settings      : leading ' + (doLead ? 'trimmed' : 'kept') + ', trailing ' + (doTrail ? 'trimmed' : 'kept') + ', blank lines ' + (dropBlanks ? 'dropped' : 'kept'));
      out.push('Input lines   : ' + fmt(source.length, 0) + '  |  output lines: ' + fmt(result.length, 0));
      out.push('Lines changed : ' + fmt(changedLines, 0));
      out.push('Whitespace characters removed: ' + fmt(removedChars, 0));
      out.push('Lines containing tabs: ' + fmt(tabs, 0) + (dropped ? '  |  blank lines dropped: ' + fmt(dropped, 0) : ''));
      out.push('Characters before/after: ' + fmt(text.length, 0) + ' / ' + fmt(result.join('\n').length, 0));
      out.push('');
      out.push('TRIMMED TEXT (between markers so empty edges stay visible)');
      out.push(rule('-', 46));
      out.push('---8<---');
      out.push(result.join('\n'));
      out.push('--->8---');
      out.push('');
      out.push('PER-LINE CHECK (first 15 lines, ^ marks a leading space, $ marks a trailing space)');
      out.push(rule('-', 46));
      result.slice(0, 15).forEach((l, i) => {
        const lead = /^ |^\t/.test(l) ? '^' : ' ';
        const trail = /[ \t]$/.test(l) ? '$' : ' ';
        out.push(padL(fmt(i + 1, 0), 3) + lead + padR(clip(l, 60), 60) + trail);
      });
      if (result.length > 15) out.push(' ... ' + fmt(result.length - 15, 0) + ' more line(s).');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ *
   * Remove lines containing                                             *
   * ------------------------------------------------------------------ */
  add({
    id: 'remove-lines-containing',
    group: G,
    name: 'Remove Lines Containing',
    desc: 'Filters lines by a keyword or regular expression and reports each match it removed.',
    fields: [
      { k: 'text', l: 'Text to filter', t: 'textarea', v: '2026-11-01 INFO starting worker pool\n2026-11-01 DEBUG cache warmed\n2026-11-02 INFO order 1084 accepted\n2026-11-02 WARN retry scheduled\n2026-11-03 DEBUG cache cleared\n2026-11-03 ERROR payment gateway timeout', rows: 6 },
      { k: 'term', l: 'Word or pattern', t: 'text', v: 'debug' },
      { k: 'mode', l: 'Match as', t: 'select', v: 'Plain text', opts: ['Plain text', 'Regular expression'] },
      { k: 'case', l: 'Letter case', t: 'select', v: 'Ignore case', opts: ['Ignore case', 'Case sensitive'] },
      { k: 'word', l: 'Matching', t: 'select', v: 'Match anywhere', opts: ['Match anywhere', 'Whole word only'] },
      { k: 'action', l: 'Action', t: 'select', v: 'Remove matching lines', opts: ['Remove matching lines', 'Keep only matching lines'] }
    ],
    run: (vals) => {
      const text = S(vals.text, 'first line\nsecond line');
      const term = S(vals.term, 'debug');
      const isRegex = S(vals.mode, 'Plain text').indexOf('Regular') === 0;
      const ignoreCase = S(vals.case, 'Ignore case').indexOf('Ignore') === 0;
      const wholeWord = S(vals.word, 'Match anywhere').indexOf('Whole') === 0;
      const keep = S(vals.action, 'Remove matching lines').indexOf('Keep') === 0;
      const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      let matcher = null;
      let patternNote = '';
      try {
        let body = isRegex ? term : escapeRe(term);
        if (wholeWord) body = '\\b(?:' + body + ')\\b';
        matcher = new RegExp(body, ignoreCase ? 'i' : '');
        patternNote = (isRegex ? 'regular expression' : 'literal text') + ' /' + body + '/' + (ignoreCase ? 'i' : '');
      } catch (err) {
        const out = [];
        out.push('REMOVE LINES CONTAINING');
        out.push(rule('=', 46));
        out.push('The pattern could not be compiled: ' + String(err && err.message ? err.message : err));
        out.push('Pattern entered: ' + term);
        out.push('Tip: close every bracket, escape dots with a backslash, or switch to plain text matching.');
        out.push('Nothing was changed.');
        return out.join('\n');
      }
      const lines = toLines(text);
      const missed = [];
      const hits = [];
      lines.forEach((line, i) => {
        if (line !== '' && matcher.test(line)) hits.push({ n: i + 1, line: line });
        else missed.push(line);
      });
      const result = keep ? hits.map((h) => h.line) : missed;
      const out = [];
      out.push('REMOVE LINES CONTAINING');
      out.push(rule('=', 46));
      out.push('Pattern       : ' + patternNote);
      out.push('Action        : ' + (keep ? 'kept only matching lines' : 'removed matching lines'));
      out.push('Total lines   : ' + fmt(lines.length, 0));
      out.push('Matching lines: ' + fmt(hits.length, 0) + '  |  remaining: ' + fmt(result.length, 0));
      out.push('Characters    : ' + fmt(text.length, 0) + ' before, ' + fmt(result.join('\n').length, 0) + ' after');
      out.push('');
      out.push('MATCHED LINES');
      out.push(rule('-', 46));
      if (!hits.length) out.push(' No line matched. Check the spelling, the case setting, or whole-word mode.');
      else {
        hits.slice(0, 20).forEach((h) => out.push(' line ' + padL(fmt(h.n, 0), 3) + ' | ' + clip(h.line, 74)));
        if (hits.length > 20) out.push(' ... ' + fmt(hits.length - 20, 0) + ' more matching line(s).');
      }
      out.push('');
      out.push('RESULT');
      out.push(rule('-', 46));
      out.push(result.length ? result.join('\n') : '(no lines remain)');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ *
   * Remove spaces                                                       *
   * ------------------------------------------------------------------ */
  add({
    id: 'remove-spaces',
    group: G,
    name: 'Remove Spaces',
    desc: 'Collapses or deletes spaces, tabs and unusual whitespace, with the option to keep line breaks.',
    fields: [
      { k: 'text', l: 'Text to clean', t: 'textarea', v: 'This   sentence has    extra spaces.\nIt also has \t tabs and a non\u2011breaking\u00a0space.\n\nAnd a blank line in the middle.', rows: 5 },
      { k: 'mode', l: 'Mode', t: 'select', v: 'Collapse runs to one space', opts: ['Collapse runs to one space', 'Remove all spaces', 'Remove all whitespace', 'Remove non-standard spaces only'] },
      { k: 'breaks', l: 'Line breaks', t: 'select', v: 'Keep line breaks', opts: ['Keep line breaks', 'Join into one line'] }
    ],
    run: (vals) => {
      const text = S(vals.text, 'too   many    spaces');
      const mode = S(vals.mode, 'Collapse runs to one space');
      const keepBreaks = S(vals.breaks, 'Keep line breaks').indexOf('Keep') === 0;
      const before = text.length;
      const spaceCount = (text.match(/ /g) || []).length;
      const tabCount = (text.match(/\t/g) || []).length;
      const breakCount = (text.match(/\n/g) || []).length;
      const oddCount = (text.match(/[\u00a0\u2000-\u200b\u202f\u205f\u3000\u2011]/g) || []).length;
      let result = text;
      result = result.replace(/\r\n?/g, '\n');
      if (mode.indexOf('Collapse') === 0) {
        result = result.replace(/[^\S\n]+/g, ' ');
        result = result.replace(/ *\n */g, '\n');
      } else if (mode.indexOf('Remove all spaces') === 0) {
        result = result.replace(/ /g, '');
        result = result.replace(/\t/g, '');
        result = result.replace(/\u00a0/g, '');
      } else if (mode.indexOf('Remove all whitespace') === 0) {
        result = result.replace(/\s+/g, '');
      } else {
        result = result.replace(/[\u00a0\u2000-\u200b\u202f\u205f\u3000\u2011]/g, '');
        result = result.replace(/\t/g, ' ');
      }
      if (!keepBreaks) {
        result = result.replace(/\n+/g, ' ').replace(/ {2,}/g, ' ').replace(/^ | $/g, '');
      }
      const after = result.length;
      const out = [];
      out.push('REMOVE SPACES');
      out.push(rule('=', 46));
      out.push('Mode          : ' + mode);
      out.push('Line breaks   : ' + (keepBreaks ? 'kept' : 'joined into one line'));
      out.push('Characters    : ' + fmt(before, 0) + ' before, ' + fmt(after, 0) + ' after  (' + fmt(before - after, 0) + ' removed)');
      out.push('Counted input : ' + fmt(spaceCount, 0) + ' spaces, ' + fmt(tabCount, 0) + ' tabs, ' + fmt(breakCount, 0) + ' line breaks, ' + fmt(oddCount, 0) + ' special spaces');
      out.push('Shrinkage     : ' + fmt(safeDiv(before - after, before, 0) * 100, 1) + '%');
      out.push('');
      out.push('CLEANED TEXT');
      out.push(rule('-', 46));
      out.push(result === '' ? '(the result is empty)' : result);
      out.push('');
      out.push('CHECK');
      out.push(rule('-', 46));
      out.push(' Output length   : ' + fmt(result.length, 0) + ' characters');
      out.push(' Line count      : ' + fmt(toLines(result).length, 0));
      out.push(' Double spaces   : ' + fmt((result.match(/ {2,}/g) || []).length, 0));
      out.push(' First 160 chars : ' + clip(result.replace(/\n/g, '\\n'), 160));
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ *
   * Text formatter                                                      *
   * ------------------------------------------------------------------ */
  add({
    id: 'text-formatter',
    group: G,
    name: 'Text Formatter',
    desc: 'Applies whitespace cleanup, case changes, sorting, de-duplication and numbering in one pass.',
    fields: [
      { k: 'text', l: 'Text to format', t: 'textarea', v: '  release notes   for build 19  \n\n* fix spacing\nthe CLIENT asked for tidy text\nFix spacing\nAdd numbering\n\n  * trim edges  ', rows: 7 },
      { k: 'whitespace', l: 'Whitespace', t: 'select', v: 'Trim and tidy', opts: ['Trim and tidy', 'Leave whitespace'] },
      { k: 'case', l: 'Letter case', t: 'select', v: 'Unchanged', opts: ['Unchanged', 'Sentence case', 'lowercase', 'UPPERCASE', 'Title Case'] },
      { k: 'sort', l: 'Sorting', t: 'select', v: 'No sorting', opts: ['No sorting', 'A to Z', 'Z to A'] },
      { k: 'dedupe', l: 'Duplicates', t: 'select', v: 'Keep duplicates', opts: ['Keep duplicates', 'Remove duplicate lines'] },
      { k: 'numbering', l: 'Line numbers', t: 'select', v: 'No numbering', opts: ['No numbering', '1. 2. 3.', '1) 2) 3)'] }
    ],
    run: (vals) => {
      const text = S(vals.text, '  messy text  ');
      const tidy = S(vals.whitespace, 'Trim and tidy').indexOf('Trim') === 0;
      const caseMode = S(vals.case, 'Unchanged');
      const sortMode = S(vals.sort, 'No sorting');
      const dedupe = S(vals.dedupe, 'Keep duplicates').indexOf('Remove') === 0;
      const numbering = S(vals.numbering, 'No numbering');
      const steps = [];
      let lines = toLines(text);
      if (tidy) {
        lines = lines.map((l) => l.replace(/^[ \t]+|[ \t]+$/g, '').replace(/[ \t]{2,}/g, ' '));
        const compact = [];
        lines.forEach((l) => {
          if (l === '' && compact.length && compact[compact.length - 1] === '') return;
          compact.push(l);
        });
        lines = compact;
        steps.push('trimmed and collapsed whitespace');
      }
      const sentenceCase = (s) => {
        const t = s.toLowerCase();
        return t.replace(/(^\s*[a-z])|([.!?]\s+[a-z])/g, (m) => m.toUpperCase());
      };
      if (caseMode === 'lowercase') { lines = lines.map((l) => l.toLowerCase()); steps.push('lowercased'); }
      else if (caseMode === 'UPPERCASE') { lines = lines.map((l) => l.toUpperCase()); steps.push('uppercased'); }
      else if (caseMode === 'Title Case') {
        lines = lines.map((l) => l.replace(/[A-Za-z][A-Za-z']*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()));
        steps.push('title cased');
      } else if (caseMode === 'Sentence case') { lines = sentenceCase(lines.join('\n')).split('\n'); steps.push('sentence cased'); }
      if (tidy) lines = lines.filter((l, i, arr) => !(l === '' && (i === 0 || i === arr.length - 1)));
      if (dedupe) {
        const seen = new Set();
        const kept = [];
        let removed = 0;
        lines.forEach((l) => {
          if (l === '') { kept.push(l); return; }
          if (seen.has(l)) { removed += 1; return; }
          seen.add(l);
          kept.push(l);
        });
        lines = kept;
        steps.push('removed ' + fmt(removed, 0) + ' duplicate line(s)');
      }
      if (tidy) {
        const before = lines.length;
        lines = lines.filter((l) => l !== '');
        if (before !== lines.length) steps.push('dropped ' + fmt(before - lines.length, 0) + ' blank line(s)');
      }
      if (sortMode === 'A to Z') { lines = lines.slice().sort((a, b) => a.localeCompare(b)); steps.push('sorted A to Z'); }
      else if (sortMode === 'Z to A') { lines = lines.slice().sort((a, b) => b.localeCompare(a)); steps.push('sorted Z to A'); }
      const bodyWords = lines.join(' ').split(/\s+/).filter(Boolean).length;
      if (numbering !== 'No numbering') {
        const width = String(lines.length).length;
        let counter = 0;
        lines = lines.map((l) => {
          if (l === '') return l;
          counter += 1;
          const n = padL(fmt(counter, 0), width);
          return (numbering === '1. 2. 3.' ? n + '. ' : n + ') ') + l;
        });
        steps.push('numbered lines');
      }
      const result = lines.join('\n');
      const out = [];
      out.push('TEXT FORMATTER');
      out.push(rule('=', 46));
      out.push('Steps applied : ' + (steps.length ? steps.join('; ') : 'none, the text was left as it was'));
      out.push('Settings      : whitespace ' + (tidy ? 'tidy' : 'as is') + ', case ' + caseMode.toLowerCase() + ', sort ' + sortMode.toLowerCase());
      out.push('Lines         : ' + fmt(toLines(text).length, 0) + ' in, ' + fmt(lines.length, 0) + ' out');
      out.push('Characters    : ' + fmt(text.length, 0) + ' in, ' + fmt(result.length, 0) + ' out');
      out.push('Words         : ' + fmt(text.split(/\s+/).filter(Boolean).length, 0) + ' in, ' + fmt(bodyWords, 0) + ' out (line numbers not counted)');
      out.push('');
      out.push('FORMATTED TEXT');
      out.push(rule('-', 46));
      out.push(result === '' ? '(the result is empty)' : result);
      out.push('');
      out.push('PREVIEW');
      out.push(rule('-', 46));
      lines.slice(0, 8).forEach((l, i) => out.push(padL(fmt(i + 1, 0), 3) + ' | ' + clip(l, 70)));
      if (lines.length > 8) out.push(' ... ' + fmt(lines.length - 8, 0) + ' more line(s).');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ *
   * URL extractor                                                       *
   * ------------------------------------------------------------------ */
  add({
    id: 'url-extractor',
    group: G,
    name: 'URL Extractor',
    desc: 'Extracts links from text, breaks down hosts, paths and query strings, and lists duplicates.',
    fields: [
      { k: 'text', l: 'Text with links', t: 'textarea', v: 'Read the guide at https://splitcraft.example/docs/text-tools?tab=urls&lang=en or browse www.splitcraft.example. Mirror: http://cdn.splitcraft.example/v19/b19-text-dev.js, plus bare splitcraft.example/help. Ping https://splitcraft.example/docs/text-tools?tab=urls&lang=en again.', rows: 5 },
      { k: 'scope', l: 'What counts as a link', t: 'select', v: 'http, https and www', opts: ['http, https and www', 'Any domain-like word'] },
      { k: 'dedupe', l: 'Duplicates', t: 'select', v: 'Remove duplicates', opts: ['Remove duplicates', 'Keep duplicates'] },
      { k: 'detail', l: 'Detail level', t: 'select', v: 'Full breakdown', opts: ['Full breakdown', 'Links only'] }
    ],
    run: (vals) => {
      const text = S(vals.text, 'See https://example.com/page?x=1 for details.');
      const scope = S(vals.scope, 'http, https and www');
      const dedupe = S(vals.dedupe, 'Remove duplicates').indexOf('Remove') === 0;
      const detail = S(vals.detail, 'Full breakdown').indexOf('Full') === 0;
      const withScheme = /(?:https?:\/\/|ftp:\/\/|www\.)[^\s<>"'`]+/gi;
      const anyDomain = /\b[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+\b(?:\/[^\s<>"'`]*)?/gi;
      const raw = String(text).match(scope.indexOf('Any') === 0 ? anyDomain : withScheme) || [];
      const cleaned = [];
      raw.forEach((u) => {
        let t = String(u).replace(/[)\]}>.,;:!?'"]+$/g, '');
        if (!t) return;
        if (scope.indexOf('Any') === 0 && /\.(js|css|png|jpg|jpeg|gif|svg|md|txt)$/i.test(t) === false && t.indexOf('/') < 0) {
          t = t;
        }
        cleaned.push(t);
      });
      const parsed = cleaned.map((u) => {
        const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(u);
        const full = hasScheme ? u : 'http://' + u.replace(/^\/+/, '');
        let proto = hasScheme ? u.split('://')[0].toLowerCase() : 'http (assumed)';
        let host = '';
        let path = '';
        let query = '';
        let hash = '';
        try {
          const obj = new URL(full);
          host = obj.hostname.toLowerCase();
          path = obj.pathname;
          query = obj.search.replace(/^\?/, '');
          hash = obj.hash.replace(/^#/, '');
        } catch (err) {
          const m = full.match(/^(?:[a-z]+:\/\/)?([^\/?#]+)([^?#]*)(?:\?([^#]*))?(?:#(.*))?$/i);
          if (m) { host = m[1] || ''; path = m[2] || ''; query = m[3] || ''; hash = m[4] || ''; }
        }
        const tld = host.indexOf('.') >= 0 ? host.split('.').pop() : '';
        return { url: u, proto: proto, host: host, path: path, query: query, hash: hash, tld: tld };
      });
      const uniq = [];
      const seen = new Set();
      parsed.forEach((p) => {
        const k = p.host + p.path + '?' + p.query;
        if (dedupe && seen.has(k)) return;
        seen.add(k);
        uniq.push(p);
      });
      const out = [];
      out.push('URL EXTRACTOR');
      out.push(rule('=', 46));
      out.push('Links found   : ' + fmt(parsed.length, 0));
      out.push('Listed        : ' + fmt(uniq.length, 0) + (dedupe ? '  (duplicates removed)' : ''));
      out.push('Scope         : ' + scope);
      out.push('Total characters inside links: ' + fmt(parsed.reduce((a, p) => a + p.url.length, 0), 0));
      out.push('');
      out.push('LINKS');
      out.push(rule('-', 46));
      if (!uniq.length) {
        out.push(' No links matched. Try "Any domain-like word" for bare names such as example.com.');
      } else {
        uniq.slice(0, 50).forEach((p, i) => {
          out.push(' ' + padL(fmt(i + 1, 0), 2) + '. ' + clip(p.url, 96));
          if (detail) {
            out.push('     host: ' + (p.host || '(none)') + ' | tld: ' + (p.tld || '(none)'));
            out.push('     path: ' + (p.path || '/') + (p.hash ? ' | fragment: ' + p.hash : ''));
            if (p.query) {
              const params = p.query.split('&').filter(Boolean).map((kv) => {
                const bits = kv.split('=');
                return (bits[0] || '') + ' = ' + (bits.length > 1 ? bits.slice(1).join('=') : '(empty)');
              });
              out.push('     query: ' + params.join('; '));
            }
          }
        });
        if (uniq.length > 50) out.push(' ... ' + fmt(uniq.length - 50, 0) + ' more link(s) not shown.');
      }
      if (detail) {
        out.push('');
        out.push('HOSTS');
        out.push(rule('-', 46));
        const byHost = Object.create(null);
        uniq.forEach((p) => { const h = p.host || '(unparsed)'; byHost[h] = (byHost[h] || 0) + 1; });
        const hosts = Object.keys(byHost).sort((a, b) => byHost[b] - byHost[a] || a.localeCompare(b));
        if (hosts.length) hosts.forEach((h) => out.push(' ' + padR(h, 34) + fmt(byHost[h], 0) + ' link(s)'));
        else out.push(' No hosts to summarise.');
        out.push('');
        out.push('SCHEMES AND EXTENSIONS');
        out.push(rule('-', 46));
        const schemes = Object.create(null);
        uniq.forEach((p) => { schemes[p.proto] = (schemes[p.proto] || 0) + 1; });
        Object.keys(schemes).sort().forEach((s) => out.push(' ' + padR(s, 16) + fmt(schemes[s], 0)));
        const tlds = Object.create(null);
        uniq.forEach((p) => { if (p.tld) tlds[p.tld] = (tlds[p.tld] || 0) + 1; });
        const tldKeys = Object.keys(tlds).sort();
        out.push(' TLDs: ' + (tldKeys.length ? tldKeys.map((k) => '.' + k + ' x' + fmt(tlds[k], 0)).join(', ') : 'none detected'));
        const withQuery = uniq.filter((p) => p.query).length;
        out.push(' Links with a query string: ' + fmt(withQuery, 0) + ' of ' + fmt(uniq.length, 0));
      }
      out.push('');
      out.push('Copy-ready list');
      out.push(rule('-', 46));
      out.push(uniq.length ? uniq.map((p) => p.url).join('\n') : 'none');
      return out.join('\n');
    }
  });
})();
