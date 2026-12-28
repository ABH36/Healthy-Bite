// not:   phrases that look like the allergen but are not (removed before matching)
// words: ingredient words that mean the allergen is present
// codes: additives made from it
// maybe: ingredients that can come from it, when the pack does not say
// tags:  Open Food Facts allergen tags
const TREE_NUTS = 'almonds?|badam|cashews?|cashewnuts?|kaju|walnuts?|akhrot|pistachios?|pista|hazelnuts?|pecans?|macadamias?|brazil nuts?|pine nuts?|chilgoza|pralines?|marzipan|gianduja';
const NAMED_NUTS = /\b(?:cashew|almond|wal|hazel|pecan|pistachio|macadamia|brazil|pine|coco|pea|ground|areca|betel|water ?chest|chest|tiger|kola|dough)[\s-]?nuts?\b/gi;

module.exports = {
    Peanuts: {
        hi: 'मूंगफली',
        words: /\b(?:peanut|ground[\s-]?nut|arachis|moong?ph?ali|mung?fali|singdana|monkey nut)/i,
        generic: { not: NAMED_NUTS, words: /\bnuts?\b/i, tag: 'en:nuts' },
        tags: ['en:peanuts']
    },
    'Tree Nuts': {
        hi: 'मेवे (बादाम, काजू, अखरोट)',
        words: new RegExp(`\\b(?:${TREE_NUTS})\\b`, 'i'),
        generic: { not: /\b(?:coco|pea|ground|areca|betel|water ?chest|tiger|kola|dough)[\s-]?nuts?\b/gi, words: /\bnuts?\b|\bdry ?fruits?\b/i },
        tags: ['en:nuts']
    },
    Dairy: {
        hi: 'दूध',
        not: /\b(?:coconut|soya?|almond|oat|rice|cashew|plant)[\s-]?(?:milk|cream|curd|yog(?:h)?urt|butter|cheese)(?: powder| solids?)?\b|\b(?:cocoa|cacao|peanut|groundnut|shea|nut|mango|kokum|sal|body)[\s-]?butter\b|\bbutter[\s-]?(?:beans?|nut|scotch flavou?r)\b|\bcream of tartar\b|\bmilk[\s-]?thistle\b|\bmilk of magnesia\b|\b(?:dairy|milk|casein|lactose)[\s-]free\b(?! milk)|\bnon[\s-]dairy\b/gi,
        words: /\bmilk|\bdairy\b|\bdoodh\b|\bwhey|\bcasein|\blactose\b|\blactalbumin|\blactoglobulin|\bbutter|\bghee\b|\bcheese|\bcheddar\b|\bmozzarella\b|\bparmesan\b|\bpaneer\b|\bcurds?\b|\bdahi\b|\byog(?:h)?urt|\bcreams?\b|\bkh?oya\b|\bkh?oa\b|\bmawa\b|\bmalai\b|\brabri\b|\bchh?en?na\b|\bchh?aa?ch?h?\b|\blassi\b|\bkefir\b|\bcustard\b/i,
        codes: ['966'],
        maybe: /\bcreamers?\b|\bwhitener\b|\bnougat\b|\bcaramel(?! colou?r)\b/i,
        tags: ['en:milk']
    },
    Gluten: {
        hi: 'ग्लूटेन (गेहूं, जौ)',
        not: /\bbuckwheat\b|\bgluten[\s-]free(?: \w+)?\b|\b(?:ragi|nachni|jowar|bajra|rice|chana|chickpea|gram|besan|singhara|rajgira|amaranth|kuttu|makk?[ai]|maize|corn|soya?|millet|jackfruit)[\s-]?(?:atta|rava|rawa|suji|semolina)\b|\bwheat[\s-]?grass\b/gi,
        words: /\bwheat|\bmaida\b|\batta\b|\baata\b|\bsemolina\b|\bs[ou]{1,2}ji\b|\bra[vw]a\b|\bdalia\b|\bbarley\b|\brye\b|\boats?\b|\boatmeal\b|\bspelt\b|\btriticale\b|\bcouscous\b|\bbulgh?ur\b|\bseitan\b|\bgluten\b|\bmalt(?:ed)?\b|\bvermicelli\b|\bbread ?crumbs?\b|\bsoy sauce\b/i,
        maybe: /^(?:edible )?(?:flour|starch|modified starch)$|\bhydroly[sz]ed vegetable protein\b|\bmulti ?grain\b|\bcereals?\b/i,
        tags: ['en:gluten']
    },
    Soy: {
        hi: 'सोया',
        words: /\bsoy|\btofu\b|\bedamame\b|\btempeh\b|\bmiso\b|\btextured vegetable protein\b/i,
        maybe: /\bhydroly[sz]ed vegetable protein\b|\b(?:vegetable )?lecithins?\b/i,
        maybeCodes: ['322'],
        maybeNot: /\b(?:sunflower|rapeseed|canola|egg)\b[^,]*lecithin|lecithin[^,]*\b(?:sunflower|rapeseed|canola)\b/i,
        tags: ['en:soybeans']
    },
    Eggs: {
        hi: 'अंडा',
        not: /\begg[\s-]?(?:less|plant|free)\b(?: \w+)?|\bveg(?:etarian)? mayonnaise\b/gi,
        words: /\beggs?\b|\banda\b|\balbum[ei]n\b|\bovalbumin\b|\bmayonnaise\b|\bmeringue\b|\blysozyme\b/i,
        codes: ['1105'],
        tags: ['en:eggs']
    },
    Fish: {
        hi: 'मछली',
        words: /\bfish|\banchov|\btuna\b|\bsalmon\b|\bsardines?\b|\bmackerel\b|\bcod\b|\bsurimi\b|\bisinglass\b|\bbombay duck\b|\bworcester/i,
        tags: ['en:fish']
    },
    Shellfish: {
        hi: 'झींगा, केकड़ा',
        not: /\boyster mushrooms?\b|\bcrab[\s-]?apples?\b/gi,
        words: /\bshrimps?\b|\bprawns?\b|\bcrabs?\b|\blobsters?\b|\bcrayfish\b|\bkrill\b|\bcrustacean|\bshellfish\b|\bmollus[ck]|\bclams?\b|\bmussels?\b|\boysters?\b|\bscallops?\b|\bsquid\b|\boctopus\b/i,
        tags: ['en:crustaceans', 'en:molluscs']
    },
    Sesame: {
        hi: 'तिल',
        words: /\bsesame\b|\btil\b|\btahini\b|\bgingelly\b/i,
        tags: ['en:sesame-seeds']
    },
    Mustard: {
        hi: 'सरसों',
        words: /\bmustard\b|\bsarson\b|\brai\b/i,
        maybe: /\bspices?\b(?! *\w*extract)|\bcondiments?\b|\bmasala\b/i,
        tags: ['en:mustard']
    },
    Sulphites: {
        hi: 'सल्फाइट',
        words: /\bsul(?:ph|f)ites?\b|\bmetabisul(?:ph|f)ite\b|\bsul(?:ph|f)ur dioxide\b/i,
        codes: ['220', '221', '222', '223', '224', '225', '226', '227', '228'],
        tags: ['en:sulphur-dioxide-and-sulphites']
    }
};
