const mongoose = require('mongoose');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const Ingredient = require('./models/Ingredient');

dotenv.config();
connectDB();

const extendedAdditives = [
  // ============================================
  // 🔴 NON-VEG / ANIMAL ORIGIN (Strictly Avoid for Veg/Jain)
  // ============================================
  {
    name: "e120",
    riskCategory: "Non-Veg (Insects)",
    riskLevel: 5,
    description: "Carmine/Cochineal. A bright red dye extracted from crushed female cochineal insects. Found in candies, yogurts, and juices.",
    aliases: ["carmine", "cochineal", "carminic acid", "natural red 4", "ci 75470"],
    childUnsafe: false
  },
  {
    name: "e441",
    riskCategory: "Non-Veg (Animal Skin/Bone)",
    riskLevel: 5,
    description: "Gelatin. Protein obtained by boiling skin, tendons, ligaments, and/or bones with water. Found in jelly, marshmallows, capsules.",
    aliases: ["gelatin", "gelatine", "hydrolyzed collagen"],
    childUnsafe: false
  },
  {
    name: "e542",
    riskCategory: "Non-Veg (Animal Bone)",
    riskLevel: 5,
    description: "Bone phosphate. Produced from animal bones. Used as an anti-caking agent and source of phosphorus.",
    aliases: ["bone phosphate", "edible bone phosphate"],
    childUnsafe: false
  },
  {
    name: "e631",
    riskCategory: "Non-Veg (Meat/Fish)",
    riskLevel: 5,
    description: "Disodium inosinate. Often prepared from meat extract or sardines (fish). Used with MSG in chips and instant noodles.",
    aliases: ["disodium inosinate", "inosinate"],
    childUnsafe: false
  },
  {
    name: "e901",
    riskCategory: "Non-Veg (Insect Secretion)",
    riskLevel: 2,
    description: "Beeswax. Wax secreted by honey bees. Used to glaze candies and fruits. Not Vegan.",
    aliases: ["beeswax", "white wax", "yellow wax"],
    childUnsafe: false
  },
  {
    name: "e904",
    riskCategory: "Non-Veg (Insect Secretion)",
    riskLevel: 2,
    description: "Shellac. A resin secreted by the female lac bug. Used for glazing chocolate and fruits (like apples).",
    aliases: ["shellac", "confectioner's glaze", "resinous glaze"],
    childUnsafe: false
  },
  {
    name: "e1000",
    riskCategory: "Non-Veg (Animal Bile)",
    riskLevel: 5,
    description: "Cholic Acid. Extracted from the bile of cows (bile acid). Used as an emulsifier.",
    aliases: ["cholic acid"],
    childUnsafe: false
  },
  {
    name: "e1105",
    riskCategory: "Non-Veg (Egg)",
    riskLevel: 2,
    description: "Lysozyme. An enzyme extracted from chicken egg whites. Used as a preservative in cheese.",
    aliases: ["lysozyme"],
    childUnsafe: false
  },

  // ============================================
  // ❓ DOUBTFUL / SUSPICIOUS (Can be Animal or Plant)
  // ============================================
  {
    name: "e422",
    riskCategory: "Doubtful (Animal Fat?)",
    riskLevel: 3,
    description: "Glycerol. A byproduct of soap making. Can come from animal fat (tallow) or vegetable oil. Halal/Veg status needs verification.",
    aliases: ["glycerol", "glycerin"],
    childUnsafe: false
  },
  {
    name: "e471",
    riskCategory: "Doubtful (Animal Fat?)",
    riskLevel: 3,
    description: "Mono- and diglycerides of fatty acids. Very common in breads and ice creams. Can be derived from pig fat or soy oil.",
    aliases: ["monoglycerides", "diglycerides"],
    childUnsafe: false
  },
  {
    name: "e472e",
    riskCategory: "Doubtful (Animal Fat?)",
    riskLevel: 3,
    description: "DATEM. Found in almost all breads and bakery items. Source of fat can be animal or vegetable.",
    aliases: ["datem", "diacetyl tartaric acid ester"],
    childUnsafe: false
  },
  {
    name: "e570",
    riskCategory: "Doubtful (Fatty Acid)",
    riskLevel: 3,
    description: "Stearic Acid. Saturated fatty acid. Can be from animal fat or plant oils.",
    aliases: ["stearic acid", "fatty acids"],
    childUnsafe: false
  },
  {
    name: "e572",
    riskCategory: "Doubtful (Animal Fat?)",
    riskLevel: 3,
    description: "Magnesium Stearate. Used in candies and pills. Source of stearic acid can be animal.",
    aliases: ["magnesium stearate"],
    childUnsafe: false
  },
  {
    name: "e635",
    riskCategory: "Doubtful (Meat/Fish?)",
    riskLevel: 5,
    description: "Disodium 5'-ribonucleotides. A mixture of E627 and E631. If E631 is animal-derived, this is also Non-Veg.",
    aliases: ["disodium 5'-ribonucleotides", "ribonucleotides"],
    childUnsafe: false
  },

  // ============================================
  // ☢️ HARMFUL CHEMICALS / HEALTH RISKS
  // ============================================
  {
    name: "e102",
    riskCategory: "Child Hazard (Hyperactivity)",
    riskLevel: 7,
    description: "Tartrazine (Yellow 5). Linked to hyperactivity in children (ADHD), asthma attacks, and allergies.",
    aliases: ["tartrazine", "yellow 5", "fd&c yellow 5"],
    childUnsafe: true
  },
  {
    name: "e110",
    riskCategory: "Child Hazard (Hyperactivity)",
    riskLevel: 7,
    description: "Sunset Yellow FCF (Yellow 6). Banned in some countries. Linked to hyperactivity and kidney tumors in animals.",
    aliases: ["sunset yellow", "yellow 6"],
    childUnsafe: true
  },
  {
    name: "e122",
    riskCategory: "Child Hazard (Allergy)",
    riskLevel: 7,
    description: "Carmoisine (Azorubine). A synthetic red dye. Can cause allergic reactions and hyperactivity.",
    aliases: ["carmoisine", "azorubine"],
    childUnsafe: true
  },
  {
    name: "e129",
    riskCategory: "Child Hazard (ADHD)",
    riskLevel: 7,
    description: "Allura Red AC (Red 40). Very common red dye. Linked to hyperactivity in kids and potential cancer risks.",
    aliases: ["allura red", "red 40"],
    childUnsafe: true
  },
  {
    name: "e133",
    riskCategory: "Synthetic Dye",
    riskLevel: 6,
    description: "Brilliant Blue FCF (Blue 1). Synthetic dye derived from petroleum. Banned in several EU countries previously.",
    aliases: ["brilliant blue", "blue 1"],
    childUnsafe: true
  },
  {
    name: "e150d",
    riskCategory: "Cancer Risk (Carcinogen)",
    riskLevel: 8,
    description: "Sulfite ammonia caramel. Found in Colas. Contains 4-MEI which is a possible human carcinogen.",
    aliases: ["caramel iv", "sulfite ammonia caramel"],
    childUnsafe: true
  },
  {
    name: "e211",
    riskCategory: "Cell Damage (DNA)",
    riskLevel: 8,
    description: "Sodium Benzoate. Found in sodas. Can form Benzene (carcinogen) when mixed with Vitamin C. May damage DNA.",
    aliases: ["sodium benzoate", "benzoate"],
    childUnsafe: true
  },
  {
    name: "e250",
    riskCategory: "Cancer Risk",
    riskLevel: 9,
    description: "Sodium Nitrite. Used in processed meats (hot dogs, bacon). Forms nitrosamines which are highly carcinogenic.",
    aliases: ["sodium nitrite", "nitrite"],
    childUnsafe: true
  },
  {
    name: "e251",
    riskCategory: "Cancer Risk",
    riskLevel: 9,
    description: "Sodium Nitrate. Similar to Nitrite. Linked to heart disease and cancer.",
    aliases: ["sodium nitrate"],
    childUnsafe: true
  },
  {
    name: "e320",
    riskCategory: "Endocrine Disruptor",
    riskLevel: 8,
    description: "Butylated hydroxyanisole (BHA). Waxy solid used to preserve fats. Potential carcinogen and hormone disruptor.",
    aliases: ["bha"],
    childUnsafe: true
  },
  {
    name: "e321",
    riskCategory: "Endocrine Disruptor",
    riskLevel: 8,
    description: "Butylated hydroxytoluene (BHT). Similar to BHA. Linked to liver and kidney damage in lab animals.",
    aliases: ["bht"],
    childUnsafe: true
  },
  {
    name: "e407",
    riskCategory: "Gut Inflammation",
    riskLevel: 6,
    description: "Carrageenan. Thickener from seaweed. Linked to digestive issues, bloating, and inflammation (IBS).",
    aliases: ["carrageenan"],
    childUnsafe: false
  },
  {
    name: "e621",
    riskCategory: "Brain Excitotoxin",
    riskLevel: 7,
    description: "Monosodium Glutamate (MSG). Can overstimulate brain cells. Causes headaches, sweating, and numbness in some people.",
    aliases: ["msg", "monosodium glutamate", "ajinomoto"],
    childUnsafe: true
  },
  {
    name: "e951",
    riskCategory: "Artificial Sweetener",
    riskLevel: 7,
    description: "Aspartame. Breakdown products include formaldehyde. Linked to headaches and neurological concerns.",
    aliases: ["aspartame", "nutrasweet"],
    childUnsafe: true
  },
  {
    name: "e952",
    riskCategory: "Banned Sweetener",
    riskLevel: 8,
    description: "Cyclamate. Banned in the USA due to cancer links, but used in other countries.",
    aliases: ["cyclamate", "cyclamic acid"],
    childUnsafe: true
  },
  {
    name: "e954",
    riskCategory: "Artificial Sweetener",
    riskLevel: 6,
    description: "Saccharin. One of the oldest artificial sweeteners. Previous cancer links debated but generally avoided by health conscious.",
    aliases: ["saccharin"],
    childUnsafe: true
  },
  {
    name: "e955",
    riskCategory: "Gut Biome Killer",
    riskLevel: 5,
    description: "Sucralose. Can reduce good gut bacteria by 50%. May increase insulin levels.",
    aliases: ["sucralose", "splenda"],
    childUnsafe: false
  },
  {
    name: "e220",
    riskCategory: "Asthma Trigger",
    riskLevel: 6,
    description: "Sulfur Dioxide. Preservative in dried fruits. Can trigger asthma attacks and destroy Vitamin B1.",
    aliases: ["sulfur dioxide", "sulphur dioxide"],
    childUnsafe: true
  },
  {
    name: "e282",
    riskCategory: "Migraine Trigger",
    riskLevel: 5,
    description: "Calcium Propionate. Bread preservative. Linked to migraines and behavioral issues in children.",
    aliases: ["calcium propionate"],
    childUnsafe: true
  },
  {
    name: "e338",
    riskCategory: "Bone Health Risk",
    riskLevel: 5,
    description: "Phosphoric Acid. Acidifier in colas. Linked to lower bone density and kidney stones.",
    aliases: ["phosphoric acid", "orthophosphoric acid"],
    childUnsafe: true
  },
  {
    name: "e476",
    riskCategory: "Gut Irritant",
    riskLevel: 4,
    description: "PGPR (Polyglycerol polyricinoleate). Used in cheap chocolate to replace cocoa butter. Can cause liver enlargement in large doses.",
    aliases: ["pgpr"],
    childUnsafe: false
  },
  {
    name: "e551",
    riskCategory: "Nanoparticle Risk",
    riskLevel: 4,
    description: "Silicon Dioxide. Anti-caking agent. Contains nanoparticles that may damage gut lining.",
    aliases: ["silicon dioxide", "silica"],
    childUnsafe: false
  },
  {
    name: "e924a",
    riskCategory: "Carcinogen Risk",
    riskLevel: 9,
    description: "Potassium Bromate. Flour improver used in bread. Banned in EU, Canada, China due to cancer link.",
    aliases: ["potassium bromate"],
    childUnsafe: true
  },
  {
    name: "e171",
    riskCategory: "Genotoxic (DNA)",
    riskLevel: 7,
    description: "Titanium Dioxide. Whitening agent in gum/toothpaste. Banned in EU as unsafe (genotoxic).",
    aliases: ["titanium dioxide", "ci 77891"],
    childUnsafe: true
  },
  {
    name: "e123",
    riskCategory: "Cancer Risk",
    riskLevel: 8,
    description: "Amaranth. Red dye. Banned in USA (1976) due to suspected cancer link.",
    aliases: ["amaranth"],
    childUnsafe: true
  },
  {
    name: "e127",
    riskCategory: "Thyroid Risk",
    riskLevel: 7,
    description: "Erythrosine (Red 3). Used in cherries. Linked to thyroid tumors in rats.",
    aliases: ["erythrosine", "red 3"],
    childUnsafe: true
  }
];

const importData = async () => {
  try {
    console.log('🔄 Connecting to DB...');
    
    let addedCount = 0;
    let skippedCount = 0;

    for (const item of extendedAdditives) {
        // Check if exists (Prevent Duplicates based on name OR aliases)
        const exists = await Ingredient.findOne({ 
            $or: [
                { name: item.name },
                { aliases: { $in: [item.name] } } // Check if E-code is already an alias
            ]
        });

        if (!exists) {
            await Ingredient.create(item);
            console.log(`✅ Added: ${item.name} (${item.riskCategory})`);
            addedCount++;
        } else {
            // OPTIONAL: Update existing record with better description if needed
            // await Ingredient.updateOne({ _id: exists._id }, item);
            console.log(`⚠️ Skipped (Exists): ${item.name}`);
            skippedCount++;
        }
    }

    console.log(`\n🎉 Import Finished! Added: ${addedCount}, Skipped: ${skippedCount}`);
    process.exit();
  } catch (error) {
    console.error(`❌ Error: ${error.message}`);
    process.exit(1);
  }
};

importData();