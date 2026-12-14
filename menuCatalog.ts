export interface MenuCategory {
  id: string;
  en: string;
  hi: string;
  icon: string;
  color: string;
}

export interface MenuItem {
  id: number;
  cat: string;
  en: string;
  hi: string;
  price: number;
  star: boolean;
  desc: string;
  img: string;
  isCelebration: boolean;
}

export const CATEGORIES: MenuCategory[] = [
  {
    "id": "signature",
    "en": "Signature Specials",
    "hi": "सिग्नेचर स्पेशल",
    "icon": "🍛",
    "color": "#d97706"
  },
  {
    "id": "pizza",
    "en": "Gourmet Pizza (8\"/11\")",
    "hi": "गॉरमेट पिज़्ज़ा",
    "icon": "🍕",
    "color": "#dc2626"
  },
  {
    "id": "burgers",
    "en": "Burgers & Wraps",
    "hi": "बर्गर और रैप्स",
    "icon": "🍔",
    "color": "#ea580c"
  },
  {
    "id": "pasta",
    "en": "Italian Pasta",
    "hi": "इटैलियन पास्ता",
    "icon": "🍝",
    "color": "#e11d48"
  },
  {
    "id": "sandwiches",
    "en": "Grilled Sandwiches",
    "hi": "ग्रिल्ड सैंडविच",
    "icon": "🥪",
    "color": "#ca8a04"
  },
  {
    "id": "momos",
    "en": "Steamed & Tandoori Momos",
    "hi": "मोमोज़",
    "icon": "🥟",
    "color": "#db2777"
  },
  {
    "id": "dosa",
    "en": "South Indian & Dosa",
    "hi": "साउथ इंडियन व डोसा",
    "icon": "🥞",
    "color": "#d97706"
  },
  {
    "id": "chaat",
    "en": "Agra Special Chaats",
    "hi": "आगरा स्पेशल चाट",
    "icon": "🥗",
    "color": "#16a34a"
  },
  {
    "id": "starters",
    "en": "Tandoori Starters",
    "hi": "तंदूरी स्टार्टर",
    "icon": "🍢",
    "color": "#b91c1c"
  },
  {
    "id": "chinese",
    "en": "Indo-Chinese",
    "hi": "इंडो-चाइनीज़",
    "icon": "🍜",
    "color": "#9333ea"
  },
  {
    "id": "paneer",
    "en": "Royal Paneer Main Course",
    "hi": "शाही पनीर",
    "icon": "🍲",
    "color": "#ea580c"
  },
  {
    "id": "dal",
    "en": "Dal & Seasonal Sabzi",
    "hi": "दाल और सब्ज़ी",
    "icon": "🥘",
    "color": "#65a30d"
  },
  {
    "id": "kofta",
    "en": "Kofta & Malai Curries",
    "hi": "कोफ्ता व मलाई करी",
    "icon": "🍛",
    "color": "#b45309"
  },
  {
    "id": "breads",
    "en": "Tandoori Roti & Naan",
    "hi": "तंदूरी रोटी व नान",
    "icon": "🫓",
    "color": "#a16207"
  },
  {
    "id": "thali",
    "en": "Royal & Deluxe Thalis",
    "hi": "शाही व डीलक्स थाली",
    "icon": "🍽️",
    "color": "#7c3aed"
  },
  {
    "id": "biryani",
    "en": "Pulao & Dum Biryani",
    "hi": "पुलाव व दम बिरयानी",
    "icon": "🍚",
    "color": "#c2410c"
  },
  {
    "id": "rice",
    "en": "Jeera & Fried Rice",
    "hi": "जीरा व फ्राइड राइस",
    "icon": "🍛",
    "color": "#0d9488"
  },
  {
    "id": "raita",
    "en": "Raita, Salad & Papad",
    "hi": "रायता, सलाद व पापड़",
    "icon": "🥒",
    "color": "#059669"
  },
  {
    "id": "shakes",
    "en": "Thick Shakes & Cold Coffee",
    "hi": "थिक शेक व कोल्ड कॉफी",
    "icon": "🥤",
    "color": "#7c3aed"
  },
  {
    "id": "mocktails",
    "en": "Virgin Mocktails & Mojitos",
    "hi": "मॉकटेल व मोहितो",
    "icon": "🍹",
    "color": "#0284c7"
  },
  {
    "id": "beverages",
    "en": "Tea, Coffee & Lassi",
    "hi": "चाय, कॉफी व लस्सी",
    "icon": "☕",
    "color": "#92400e"
  },
  {
    "id": "sweets",
    "en": "Hot Indian Sweets",
    "hi": "गरमागरम मिठाई",
    "icon": "🍮",
    "color": "#d97706"
  },
  {
    "id": "cakes",
    "en": "Eggless Birthday Cakes",
    "hi": "एगलेस बर्थडे केक",
    "icon": "🎂",
    "color": "#db2777"
  },
  {
    "id": "biscuit_cakes",
    "en": "Biscuit Cakes & Pastries",
    "hi": "बिस्किट केक व पेस्ट्री",
    "icon": "🍰",
    "color": "#8b5cf6"
  },
  {
    "id": "dairymilk",
    "en": "Dairy Milk & Chocolates",
    "hi": "डेयरी मिल्क व चॉकलेट",
    "icon": "🍫",
    "color": "#4f46e5"
  },
  {
    "id": "birthday_store",
    "en": "Full Birthday Saman & Decor",
    "hi": "फुल बर्थडे सामान व डेकोर",
    "icon": "🎉",
    "color": "#e11d48"
  },
  {
    "id": "party_combos",
    "en": "Party & Family Combos",
    "hi": "पार्टी व फैमिली कॉम्बो",
    "icon": "🎊",
    "color": "#2563eb"
  }
];

export const MENU_ITEMS: MenuItem[] = [
  {
    "id": 1,
    "cat": "signature",
    "en": "Paneer Butter Masala (Signature)",
    "hi": "पनीर बटर मसाला",
    "price": 170,
    "star": true,
    "desc": "Rich velvety tomato-cashew gravy with soft malai paneer cubes.",
    "img": "/dishes/1.webp",
    "isCelebration": false
  },
  {
    "id": 2,
    "cat": "signature",
    "en": "Vansh Royal Handi Paneer",
    "hi": "वंश रॉयल हांडी पनीर",
    "price": 195,
    "star": true,
    "desc": "Slow-cooked clay-pot paneer infused with roasted spices & cream.",
    "img": "/dishes/2.webp",
    "isCelebration": false
  },
  {
    "id": 3,
    "cat": "signature",
    "en": "Dal Makhani 360 Tadka",
    "hi": "दाल मखनी 360 तड़का",
    "price": 150,
    "star": true,
    "desc": "Overnight simmered black lentils finished with white butter.",
    "img": "/dishes/3.webp",
    "isCelebration": false
  },
  {
    "id": 4,
    "cat": "signature",
    "en": "Malpura Special Kadhai Paneer",
    "hi": "मलपुरा स्पेशल कढ़ाई पनीर",
    "price": 180,
    "star": true,
    "desc": "Wok-tossed cottage cheese with bell peppers & crushed coriander.",
    "img": "/dishes/4.webp",
    "isCelebration": false
  },
  {
    "id": 5,
    "cat": "signature",
    "en": "Shahi Navratan Korma",
    "hi": "शाही नवरतन कोरमा",
    "price": 185,
    "star": true,
    "desc": "Nine-gem royal mild sweet-savory curry with dry fruits.",
    "img": "/dishes/5.webp",
    "isCelebration": false
  },
  {
    "id": 6,
    "cat": "signature",
    "en": "Paneer Lababdar Royal",
    "hi": "पनीर लबाबदार रॉयल",
    "price": 185,
    "star": true,
    "desc": "Grated & cubed paneer in aromatic onion-tomato makhani sauce.",
    "img": "/dishes/6.webp",
    "isCelebration": false
  },
  {
    "id": 7,
    "cat": "signature",
    "en": "Mushroom Masala Maharaja",
    "hi": "मशरूम मसाला महाराजा",
    "price": 175,
    "star": false,
    "desc": "Button mushrooms simmered in spicy Agra masala gravy.",
    "img": "/dishes/7.webp",
    "isCelebration": false
  },
  {
    "id": 8,
    "cat": "signature",
    "en": "Vansh Chef's Special Platter",
    "hi": "वंश शेफ स्पेशल प्लैटर",
    "price": 260,
    "star": true,
    "desc": "Assortment of 4 signature starters with mint & tamarind dips.",
    "img": "/dishes/8.webp",
    "isCelebration": false
  },
  {
    "id": 9,
    "cat": "pizza",
    "en": "8\" Indo Masala Paneer Pizza",
    "hi": "8\" इंडो मसाला पनीर पिज़्ज़ा",
    "price": 190,
    "star": true,
    "desc": "Crispy hand-tossed crust topped with tandoori paneer & mozzarella.",
    "img": "/dishes/9.webp",
    "isCelebration": false
  },
  {
    "id": 10,
    "cat": "pizza",
    "en": "8\" Classic Margherita Cheese Pizza",
    "hi": "8\" क्लासिक मार्गेरिटा पिज़्ज़ा",
    "price": 140,
    "star": true,
    "desc": "100% real mozzarella, basil leaves & zesty Italian tomato sauce.",
    "img": "/dishes/10.webp",
    "isCelebration": false
  },
  {
    "id": 11,
    "cat": "pizza",
    "en": "8\" Farm Fresh Veggie Supreme",
    "hi": "8\" फार्म फ्रेश वेजी पिज़्ज़ा",
    "price": 175,
    "star": false,
    "desc": "Loaded with capsicum, sweet corn, onion, tomato & black olives.",
    "img": "/dishes/11.webp",
    "isCelebration": false
  },
  {
    "id": 12,
    "cat": "pizza",
    "en": "8\" Tandoori Makhani Paneer Pizza",
    "hi": "8\" तंदूरी मखनी पनीर पिज़्ज़ा",
    "price": 210,
    "star": true,
    "desc": "Smoky paneer cubes over creamy makhani base & double cheese.",
    "img": "/dishes/12.webp",
    "isCelebration": false
  },
  {
    "id": 13,
    "cat": "pizza",
    "en": "8\" Sweet Corn & Jalapeno Pizza",
    "hi": "8\" स्वीट कॉर्न और जलापेनो पिज़्ज़ा",
    "price": 165,
    "star": false,
    "desc": "Golden sweet corn, spicy jalapenos & gooey cheddar-mozzarella.",
    "img": "/dishes/13.webp",
    "isCelebration": false
  },
  {
    "id": 14,
    "cat": "pizza",
    "en": "11\" Vansh 360 Grand Family Pizza",
    "hi": "11\" वंश 360 ग्रैंड फैमिली पिज़्ज़ा",
    "price": 290,
    "star": true,
    "desc": "Large 11-inch celebration pizza with 7 exotic veg toppings.",
    "img": "/dishes/14.webp",
    "isCelebration": false
  },
  {
    "id": 15,
    "cat": "pizza",
    "en": "8\" Double Cheese Burst Pizza",
    "hi": "8\" डबल चीज़ बर्स्ट पिज़्ज़ा",
    "price": 220,
    "star": true,
    "desc": "Molten liquid cheese core inside a golden baked crust.",
    "img": "/dishes/15.webp",
    "isCelebration": false
  },
  {
    "id": 16,
    "cat": "pizza",
    "en": "8\" Peppy Paneer & Red Paprika",
    "hi": "8\" पेप्पी पनीर व रेड पैप्रिका",
    "price": 195,
    "star": false,
    "desc": "Spiced paneer chunks with crunchy capsicum and red paprika.",
    "img": "/dishes/16.webp",
    "isCelebration": false
  },
  {
    "id": 17,
    "cat": "burgers",
    "en": "Vansh Crispy Aloo Tikki Burger",
    "hi": "वंश क्रिस्पी आलू टिक्की बर्गर",
    "price": 65,
    "star": true,
    "desc": "Herb-spiced potato patty with tangy mayo & fresh lettuce.",
    "img": "/dishes/17.webp",
    "isCelebration": false
  },
  {
    "id": 18,
    "cat": "burgers",
    "en": "Double Cheese Maharaja Veg Burger",
    "hi": "डबल चीज़ महाराजा वेज बर्गर",
    "price": 110,
    "star": true,
    "desc": "Double veggie patty stacked with 2 cheese slices & jalapenos.",
    "img": "/dishes/18.webp",
    "isCelebration": false
  },
  {
    "id": 19,
    "cat": "burgers",
    "en": "Crunchy Paneer Patty Burger",
    "hi": "क्रंची पनीर पैटी बर्गर",
    "price": 95,
    "star": false,
    "desc": "Golden fried thick paneer slab with tandoori mint sauce.",
    "img": "/dishes/19.webp",
    "isCelebration": false
  },
  {
    "id": 20,
    "cat": "burgers",
    "en": "Mexican Salsa & Nacho Burger",
    "hi": "मैक्सिकन साल्सा व नाचो बर्गर",
    "price": 105,
    "star": false,
    "desc": "Crunchy tortilla chips, spicy salsa & melted cheese sauce.",
    "img": "/dishes/20.webp",
    "isCelebration": false
  },
  {
    "id": 21,
    "cat": "burgers",
    "en": "Paneer Tikka Kathi Roll Wrap",
    "hi": "पनीर टिक्का काठी रोल",
    "price": 115,
    "star": true,
    "desc": "Char-grilled paneer tikka wrapped in flaky laccha paratha.",
    "img": "/dishes/21.webp",
    "isCelebration": false
  },
  {
    "id": 22,
    "cat": "burgers",
    "en": "Crispy Veggie Mayo Wrap",
    "hi": "क्रिस्पी वेजी मेयो रैप",
    "price": 85,
    "star": false,
    "desc": "Crunchy vegetable strips, sweet corn & creamy garlic mayo.",
    "img": "/dishes/22.webp",
    "isCelebration": false
  },
  {
    "id": 23,
    "cat": "burgers",
    "en": "Cheesy Corn & Spinach Roll",
    "hi": "चीज़ी कॉर्न व पालक रोल",
    "price": 95,
    "star": false,
    "desc": "Melted cheese, baby spinach and spiced corn rolled warm.",
    "img": "/dishes/23.webp",
    "isCelebration": false
  },
  {
    "id": 24,
    "cat": "pasta",
    "en": "Creamy White Sauce Alfredo Pasta",
    "hi": "क्रीमी व्हाइट सॉस पास्ता",
    "price": 145,
    "star": true,
    "desc": "Penne tossed in velvety parmesan-herb cream sauce with veggies.",
    "img": "/dishes/24.webp",
    "isCelebration": false
  },
  {
    "id": 25,
    "cat": "pasta",
    "en": "Tangy Red Sauce Arrabbiata Pasta",
    "hi": "टैंगी रेड सॉस पास्ता",
    "price": 135,
    "star": false,
    "desc": "Slow-cooked Italian plum tomato sauce with garlic & chilli flakes.",
    "img": "/dishes/25.webp",
    "isCelebration": false
  },
  {
    "id": 26,
    "cat": "pasta",
    "en": "Pink Sauce Mix Makhani Pasta",
    "hi": "पिंक सॉस मिक्स पास्ता",
    "price": 155,
    "star": true,
    "desc": "Best of both worlds—rich blend of creamy white & tangy red sauce.",
    "img": "/dishes/26.webp",
    "isCelebration": false
  },
  {
    "id": 27,
    "cat": "pasta",
    "en": "Baked Cheese Macaroni Gratin",
    "hi": "बेक्ड चीज़ मैकरोनी",
    "price": 165,
    "star": false,
    "desc": "Oven-baked macaroni loaded with golden bubbling mozzarella.",
    "img": "/dishes/27.webp",
    "isCelebration": false
  },
  {
    "id": 28,
    "cat": "pasta",
    "en": "Tandoori Paneer Fusion Penne",
    "hi": "तंदूरी पनीर फ्यूज़न पास्ता",
    "price": 170,
    "star": true,
    "desc": "Smoky tikka paneer tossed with penne in spiced cream sauce.",
    "img": "/dishes/28.webp",
    "isCelebration": false
  },
  {
    "id": 29,
    "cat": "pasta",
    "en": "Aglio Olio Exotic Veg Spaghetti",
    "hi": "एग्लियो ओलियो स्पैगेटी",
    "price": 150,
    "star": false,
    "desc": "Olive oil, roasted garlic, broccoli, olives & herbs.",
    "img": "/dishes/29.webp",
    "isCelebration": false
  },
  {
    "id": 30,
    "cat": "sandwiches",
    "en": "Bombay Masala Cheese Grill",
    "hi": "बॉम्बे मसाला चीज़ ग्रिल",
    "price": 85,
    "star": true,
    "desc": "Triple-layer spiced potato, green chutney, veggies & cheese.",
    "img": "/dishes/30.webp",
    "isCelebration": false
  },
  {
    "id": 31,
    "cat": "sandwiches",
    "en": "Paneer Tikka Club Sandwich",
    "hi": "पनीर टिक्का क्लब सैंडविच",
    "price": 115,
    "star": true,
    "desc": "3-tier jumbo grilled sandwich stuffed with tandoori paneer.",
    "img": "/dishes/31.webp",
    "isCelebration": false
  },
  {
    "id": 32,
    "cat": "sandwiches",
    "en": "Sweet Corn & Mayo Toastie",
    "hi": "स्वीट कॉर्न व मेयो सैंडविच",
    "price": 80,
    "star": false,
    "desc": "Creamy sweet corn, black pepper and melted mozzarella grill.",
    "img": "/dishes/32.webp",
    "isCelebration": false
  },
  {
    "id": 33,
    "cat": "sandwiches",
    "en": "Veg Cheese Coleslaw Cold Sandwich",
    "hi": "वेज चीज़ कोलेस्लॉ सैंडविच",
    "price": 70,
    "star": false,
    "desc": "Fresh shredded cabbage, carrot & creamy dressing on soft bread.",
    "img": "/dishes/33.webp",
    "isCelebration": false
  },
  {
    "id": 34,
    "cat": "sandwiches",
    "en": "Chilli Cheese Garlic Toast (4 Pcs)",
    "hi": "चिली चीज़ गार्लिक टोस्ट",
    "price": 90,
    "star": true,
    "desc": "Crispy baguette slices topped with garlic butter, chilli & cheese.",
    "img": "/dishes/34.webp",
    "isCelebration": false
  },
  {
    "id": 35,
    "cat": "sandwiches",
    "en": "Vansh 360 Jumbo Tower Sandwich",
    "hi": "वंश 360 जंबो टावर सैंडविच",
    "price": 130,
    "star": true,
    "desc": "4-layer celebration sandwich served with French fries & dip.",
    "img": "/dishes/35.webp",
    "isCelebration": false
  },
  {
    "id": 36,
    "cat": "momos",
    "en": "Steamed Veg Darjeeling Momos (8 Pcs)",
    "hi": "स्टीम्ड वेज मोमोज़",
    "price": 75,
    "star": true,
    "desc": "Delicate steamed dumplings filled with spiced cabbage & carrots.",
    "img": "/dishes/36.webp",
    "isCelebration": false
  },
  {
    "id": 37,
    "cat": "momos",
    "en": "Paneer Steamed Momos (8 Pcs)",
    "hi": "पनीर स्टीम्ड मोमोज़",
    "price": 95,
    "star": true,
    "desc": "Juicy grated cottage cheese & herb filling with spicy red chutney.",
    "img": "/dishes/37.webp",
    "isCelebration": false
  },
  {
    "id": 38,
    "cat": "momos",
    "en": "Crispy Kurkure Fried Momos (8 Pcs)",
    "hi": "क्रिस्पी कुरकुरे मोमोज़",
    "price": 110,
    "star": true,
    "desc": "Crunchy cornflake-coated fried momos with tandoori mayo.",
    "img": "/dishes/38.webp",
    "isCelebration": false
  },
  {
    "id": 39,
    "cat": "momos",
    "en": "Smoky Tandoori Masala Momos (8 Pcs)",
    "hi": "तंदूरी मसाला मोमोज़",
    "price": 125,
    "star": false,
    "desc": "Marinated in yogurt spices and roasted in clay tandoor.",
    "img": "/dishes/39.webp",
    "isCelebration": false
  },
  {
    "id": 40,
    "cat": "momos",
    "en": "Chilli Gravy Pan-Tossed Momos",
    "hi": "चिली ग्रेवी मोमोज़",
    "price": 120,
    "star": false,
    "desc": "Tossed in spicy Indo-Chinese Schezwan garlic sauce.",
    "img": "/dishes/40.webp",
    "isCelebration": false
  },
  {
    "id": 41,
    "cat": "momos",
    "en": "Afghani Malai Creamy Momos",
    "hi": "अफगानी मलाई मोमोज़",
    "price": 135,
    "star": true,
    "desc": "Rich cashew-cream marinated momos grilled to perfection.",
    "img": "/dishes/41.webp",
    "isCelebration": false
  },
  {
    "id": 42,
    "cat": "dosa",
    "en": "Crispy Masala Dosa with Sambar",
    "hi": "क्रिस्पी मसाला डोसा",
    "price": 110,
    "star": true,
    "desc": "Golden fermented rice crepe filled with spiced potato masala.",
    "img": "/dishes/42.webp",
    "isCelebration": false
  },
  {
    "id": 43,
    "cat": "dosa",
    "en": "Mysore Paneer Masala Dosa",
    "hi": "मैसूर पनीर मसाला डोसा",
    "price": 140,
    "star": true,
    "desc": "Spicy Mysore red chutney spread with grated paneer & aloo.",
    "img": "/dishes/43.webp",
    "isCelebration": false
  },
  {
    "id": 44,
    "cat": "dosa",
    "en": "Paper Plain Ghee Roast Dosa",
    "hi": "पेपर प्लेन घी रोस्ट डोसा",
    "price": 95,
    "star": false,
    "desc": "Extra-long crispy dosa roasted in pure desi ghee.",
    "img": "/dishes/44.webp",
    "isCelebration": false
  },
  {
    "id": 45,
    "cat": "dosa",
    "en": "Rava Onion Masala Dosa",
    "hi": "रवा अनियन मसाला डोसा",
    "price": 125,
    "star": false,
    "desc": "Lacy semolina crepe studded with onions, curry leaves & cashews.",
    "img": "/dishes/45.webp",
    "isCelebration": false
  },
  {
    "id": 46,
    "cat": "dosa",
    "en": "Cheese Burst Spring Dosa",
    "hi": "चीज़ बर्स्ट स्प्रिंग डोसा",
    "price": 150,
    "star": true,
    "desc": "Loaded with Indo-Chinese veggies, paneer & melted cheese.",
    "img": "/dishes/46.webp",
    "isCelebration": false
  },
  {
    "id": 47,
    "cat": "dosa",
    "en": "Steamed Idli Sambar (3 Pcs)",
    "hi": "स्टीम्ड इडली सांभर",
    "price": 70,
    "star": false,
    "desc": "Fluffy rice-lentil cakes served with hot sambar & 2 chutneys.",
    "img": "/dishes/47.webp",
    "isCelebration": false
  },
  {
    "id": 48,
    "cat": "dosa",
    "en": "Crispy Medu Vada Sambar (3 Pcs)",
    "hi": "क्रिस्पी मेदु वड़ा सांभर",
    "price": 80,
    "star": false,
    "desc": "Golden urad dal donuts served with coconut chutney & sambar.",
    "img": "/dishes/48.webp",
    "isCelebration": false
  },
  {
    "id": 49,
    "cat": "dosa",
    "en": "Mix Veg Uttapam Platter",
    "hi": "मिक्स वेज उत्तपम",
    "price": 105,
    "star": false,
    "desc": "Thick soft pancake topped with tomatoes, onions, capsicum & coriander.",
    "img": "/dishes/49.webp",
    "isCelebration": false
  },
  {
    "id": 50,
    "cat": "chaat",
    "en": "Agra Special Crispy Aloo Tikki Chaat",
    "hi": "आगरा स्पेशल आलू टिक्की चाट",
    "price": 65,
    "star": true,
    "desc": "Desi ghee roasted potato patties topped with curd, saunth & sev.",
    "img": "/dishes/50.webp",
    "isCelebration": false
  },
  {
    "id": 51,
    "cat": "chaat",
    "en": "Raj Kachori Royal Chaat",
    "hi": "राज कचौरी रॉयल चाट",
    "price": 85,
    "star": true,
    "desc": "Giant crispy puri stuffed with sprouts, bhalla, pomegranate & chutneys.",
    "img": "/dishes/51.webp",
    "isCelebration": false
  },
  {
    "id": 52,
    "cat": "chaat",
    "en": "Dahi Bhalla Papdi Chaat",
    "hi": "दही भल्ला पापड़ी चाट",
    "price": 75,
    "star": false,
    "desc": "Melt-in-mouth lentil dumplings in sweet chilled yogurt & spices.",
    "img": "/dishes/52.webp",
    "isCelebration": false
  },
  {
    "id": 53,
    "cat": "chaat",
    "en": "Pani Puri / Golgappe (8 Pcs)",
    "hi": "पानी पूरी / गोलगप्पे",
    "price": 45,
    "star": true,
    "desc": "Crispy semolina puris with tangy pudina & sweet tamarind water.",
    "img": "/dishes/53.webp",
    "isCelebration": false
  },
  {
    "id": 54,
    "cat": "chaat",
    "en": "Dahi Puri Chaat (6 Pcs)",
    "hi": "दही पूरी चाट",
    "price": 60,
    "star": false,
    "desc": "Crispy puris filled with spiced potatoes, chilled curd & nylon sev.",
    "img": "/dishes/54.webp",
    "isCelebration": false
  },
  {
    "id": 55,
    "cat": "chaat",
    "en": "Bhel Puri Mumbai-Agra Style",
    "hi": "भेल पूरी",
    "price": 55,
    "star": false,
    "desc": "Puffed rice tossed with onions, raw mango, peanuts & tangy chutneys.",
    "img": "/dishes/55.webp",
    "isCelebration": false
  },
  {
    "id": 56,
    "cat": "chaat",
    "en": "Samosa Chole Chaat (2 Pcs)",
    "hi": "समोसा छोले चाट",
    "price": 65,
    "star": false,
    "desc": "Crushed hot samosas topped with spicy pindi chole & mint chutney.",
    "img": "/dishes/56.webp",
    "isCelebration": false
  },
  {
    "id": 57,
    "cat": "starters",
    "en": "Paneer Tikka Shashlik (8 Pcs)",
    "hi": "पनीर टिक्का शशलिक",
    "price": 185,
    "star": true,
    "desc": "Char-grilled cottage cheese cubes, onion & capsicum with mint dip.",
    "img": "/dishes/57.webp",
    "isCelebration": false
  },
  {
    "id": 58,
    "cat": "starters",
    "en": "Paneer Malai Tikka (8 Pcs)",
    "hi": "पनीर मलाई टिक्का",
    "price": 195,
    "star": true,
    "desc": "Creamy cashew-cardamom marinated paneer roasted in tandoor.",
    "img": "/dishes/58.webp",
    "isCelebration": false
  },
  {
    "id": 59,
    "cat": "starters",
    "en": "Hara Bhara Kabab (8 Pcs)",
    "hi": "हरा भरा कबाब",
    "price": 145,
    "star": true,
    "desc": "Spinach, green peas & potato patties stuffed with cashew.",
    "img": "/dishes/59.webp",
    "isCelebration": false
  },
  {
    "id": 60,
    "cat": "starters",
    "en": "Dahi Ke Sholey (6 Pcs)",
    "hi": "दही के शोले",
    "price": 160,
    "star": false,
    "desc": "Crispy bread rolls stuffed with spiced hung curd & bell peppers.",
    "img": "/dishes/60.webp",
    "isCelebration": false
  },
  {
    "id": 61,
    "cat": "starters",
    "en": "Tandoori Stuffed Mushroom Tikka",
    "hi": "तंदूरी स्टफ्ड मशरूम टिक्का",
    "price": 175,
    "star": false,
    "desc": "Juicy mushrooms filled with spiced cheese and grilled smoky.",
    "img": "/dishes/61.webp",
    "isCelebration": false
  },
  {
    "id": 62,
    "cat": "starters",
    "en": "Tandoori Soya Chaap Masala",
    "hi": "तंदूरी सोया चाप मसाला",
    "price": 155,
    "star": true,
    "desc": "Protein-rich soya chaap marinated in spicy red tikka masala.",
    "img": "/dishes/62.webp",
    "isCelebration": false
  },
  {
    "id": 63,
    "cat": "starters",
    "en": "Afghani Malai Soya Chaap",
    "hi": "अफगानी मलाई सोया चाप",
    "price": 165,
    "star": false,
    "desc": "Rich creamy white marinade soya chaap served with ring onions.",
    "img": "/dishes/63.webp",
    "isCelebration": false
  },
  {
    "id": 64,
    "cat": "chinese",
    "en": "Chilli Paneer Dry / Gravy",
    "hi": "चिली पनीर ड्राई / ग्रेवी",
    "price": 165,
    "star": true,
    "desc": "Crispy paneer cubes tossed with capsicum, onion & soy-chilli glaze.",
    "img": "/dishes/64.webp",
    "isCelebration": false
  },
  {
    "id": 65,
    "cat": "chinese",
    "en": "Veg Manchurian Dry / Gravy (8 Balls)",
    "hi": "वेज मंचूरियन",
    "price": 135,
    "star": true,
    "desc": "Crispy vegetable dumplings in savory garlic-ginger soy sauce.",
    "img": "/dishes/65.webp",
    "isCelebration": false
  },
  {
    "id": 66,
    "cat": "chinese",
    "en": "Crispy Honey Chilli Potato",
    "hi": "क्रिस्पी हनी चिली पोटैटो",
    "price": 130,
    "star": true,
    "desc": "Golden potato fingers glazed with honey, sesame seeds & chilli.",
    "img": "/dishes/66.webp",
    "isCelebration": false
  },
  {
    "id": 67,
    "cat": "chinese",
    "en": "Veg Hakka Noodles",
    "hi": "वेज हक्का नूडल्स",
    "price": 115,
    "star": false,
    "desc": "Wok-tossed noodles with crunchy julienned vegetables & light soy.",
    "img": "/dishes/67.webp",
    "isCelebration": false
  },
  {
    "id": 68,
    "cat": "chinese",
    "en": "Paneer Schezwan Spicy Noodles",
    "hi": "पनीर शेज़वान नूडल्स",
    "price": 135,
    "star": false,
    "desc": "Fiery homemade Schezwan sauce tossed with noodles & paneer.",
    "img": "/dishes/68.webp",
    "isCelebration": false
  },
  {
    "id": 69,
    "cat": "chinese",
    "en": "Crispy Veg Spring Rolls (6 Pcs)",
    "hi": "क्रिस्पी वेज स्प्रिंग रोल",
    "price": 110,
    "star": false,
    "desc": "Thin golden pastry rolls stuffed with seasoned stir-fried veggies.",
    "img": "/dishes/69.webp",
    "isCelebration": false
  },
  {
    "id": 70,
    "cat": "chinese",
    "en": "Crispy Baby Corn Salt & Pepper",
    "hi": "क्रिस्पी बेबी कॉर्न",
    "price": 145,
    "star": false,
    "desc": "Batter-fried baby corn tossed with crushed pepper & spring onions.",
    "img": "/dishes/70.webp",
    "isCelebration": false
  },
  {
    "id": 71,
    "cat": "chinese",
    "en": "Hot & Sour / Manchow Veg Soup",
    "hi": "वेज मंचाउ सूप",
    "price": 85,
    "star": false,
    "desc": "Steaming aromatic vegetable broth topped with crispy noodles.",
    "img": "/dishes/71.webp",
    "isCelebration": false
  },
  {
    "id": 72,
    "cat": "paneer",
    "en": "Shahi Paneer White/Red Gravy",
    "hi": "शाही पनीर",
    "price": 175,
    "star": true,
    "desc": "Mughlai-style rich creamy gravy with saffron & cardamom notes.",
    "img": "/dishes/72.webp",
    "isCelebration": false
  },
  {
    "id": 73,
    "cat": "paneer",
    "en": "Matar Paneer Home Style",
    "hi": "मटर पनीर",
    "price": 155,
    "star": false,
    "desc": "Soft cottage cheese and sweet green peas in spiced tomato curry.",
    "img": "/dishes/73.webp",
    "isCelebration": false
  },
  {
    "id": 74,
    "cat": "paneer",
    "en": "Palak Paneer Lasooni",
    "hi": "लसूनी पालक पनीर",
    "price": 160,
    "star": true,
    "desc": "Fresh pureed spinach tempered with golden roasted garlic & paneer.",
    "img": "/dishes/74.webp",
    "isCelebration": false
  },
  {
    "id": 75,
    "cat": "paneer",
    "en": "Paneer Do Pyaza",
    "hi": "पनीर दो प्याज़ा",
    "price": 170,
    "star": false,
    "desc": "Cottage cheese cooked with double onions in rich masala.",
    "img": "/dishes/75.webp",
    "isCelebration": false
  },
  {
    "id": 76,
    "cat": "paneer",
    "en": "Paneer Tikka Masala Gravy",
    "hi": "पनीर टिक्का मसाला",
    "price": 190,
    "star": true,
    "desc": "Tandoor-roasted paneer tikka simmered in smoky spicy gravy.",
    "img": "/dishes/76.webp",
    "isCelebration": false
  },
  {
    "id": 77,
    "cat": "paneer",
    "en": "Paneer Bhurji Masala",
    "hi": "पनीर भुर्जी मसाला",
    "price": 175,
    "star": false,
    "desc": "Scrambled fresh paneer sautéed with onions, tomatoes & green chillies.",
    "img": "/dishes/77.webp",
    "isCelebration": false
  },
  {
    "id": 78,
    "cat": "paneer",
    "en": "Paneer Pasanda Stuffed",
    "hi": "पनीर पसंदा",
    "price": 195,
    "star": false,
    "desc": "Stuffed paneer sandwiches in silky almond-cashew cream gravy.",
    "img": "/dishes/78.webp",
    "isCelebration": false
  },
  {
    "id": 79,
    "cat": "paneer",
    "en": "Paneer Kolhapuri Spicy",
    "hi": "पनीर कोल्हापुरी",
    "price": 180,
    "star": false,
    "desc": "Bold roasted coconut & red chilli spiced Maharashtrian curry.",
    "img": "/dishes/79.webp",
    "isCelebration": false
  },
  {
    "id": 80,
    "cat": "dal",
    "en": "Yellow Dal Tadka Desi Ghee",
    "hi": "दाल तड़का देसी घी",
    "price": 120,
    "star": true,
    "desc": "Arhar & moong lentils tempered with cumin, garlic & pure ghee.",
    "img": "/dishes/80.webp",
    "isCelebration": false
  },
  {
    "id": 81,
    "cat": "dal",
    "en": "Dal Fry Dhaba Style",
    "hi": "दाल फ्राई ढाबा स्टाइल",
    "price": 110,
    "star": false,
    "desc": "Creamy yellow lentils sautéed with onions, tomatoes & kasuri methi.",
    "img": "/dishes/81.webp",
    "isCelebration": false
  },
  {
    "id": 82,
    "cat": "dal",
    "en": "Mix Veg Jalfrezi",
    "hi": "मिक्स वेज जलफ्रेज़ी",
    "price": 140,
    "star": true,
    "desc": "Seasonal garden vegetables cooked in semi-dry tangy masala.",
    "img": "/dishes/82.webp",
    "isCelebration": false
  },
  {
    "id": 83,
    "cat": "dal",
    "en": "Aloo Gobhi Adraki Masala",
    "hi": "आलू गोभी अदरकी",
    "price": 125,
    "star": false,
    "desc": "Cauliflower florets and potatoes tossed with julienned ginger.",
    "img": "/dishes/83.webp",
    "isCelebration": false
  },
  {
    "id": 84,
    "cat": "dal",
    "en": "Jeera Aloo Hing Tadka",
    "hi": "जीरा आलू हींग तड़का",
    "price": 105,
    "star": false,
    "desc": "Baby potatoes roasted with cumin seeds, asafoetida & coriander.",
    "img": "/dishes/84.webp",
    "isCelebration": false
  },
  {
    "id": 85,
    "cat": "dal",
    "en": "Bhindi Do Pyaza Crispy",
    "hi": "भिंडी दो प्याज़ा",
    "price": 130,
    "star": false,
    "desc": "Fresh okra sautéed with diced onions, tomatoes & dry mango powder.",
    "img": "/dishes/85.webp",
    "isCelebration": false
  },
  {
    "id": 86,
    "cat": "dal",
    "en": "Pindi Chole Masala",
    "hi": "पिंडी छोले मसाला",
    "price": 135,
    "star": true,
    "desc": "Authentic North Indian spiced chickpeas slow-cooked with tea & spices.",
    "img": "/dishes/86.webp",
    "isCelebration": false
  },
  {
    "id": 87,
    "cat": "kofta",
    "en": "Malai Kofta White Cashew Gravy",
    "hi": "मलाई कोफ्ता",
    "price": 185,
    "star": true,
    "desc": "Soft paneer-khoya dumplings in rich mildly sweet cashew cream.",
    "img": "/dishes/87.webp",
    "isCelebration": false
  },
  {
    "id": 88,
    "cat": "kofta",
    "en": "Veg Nargisi Kofta Curry",
    "hi": "वेज नर्गिसी कोफ्ता",
    "price": 175,
    "star": false,
    "desc": "Stuffed vegetable & paneer koftas in aromatic brown gravy.",
    "img": "/dishes/88.webp",
    "isCelebration": false
  },
  {
    "id": 89,
    "cat": "kofta",
    "en": "Methi Matar Malai",
    "hi": "मेथी मटर मलाई",
    "price": 165,
    "star": true,
    "desc": "Fresh fenugreek leaves and green peas in velvety cream sauce.",
    "img": "/dishes/89.webp",
    "isCelebration": false
  },
  {
    "id": 90,
    "cat": "kofta",
    "en": "Kaju Curry Masala",
    "hi": "काजू करी मसाला",
    "price": 210,
    "star": true,
    "desc": "Roasted whole cashews simmered in rich royal tomato-onion gravy.",
    "img": "/dishes/90.webp",
    "isCelebration": false
  },
  {
    "id": 91,
    "cat": "kofta",
    "en": "Dum Aloo Kashmiri",
    "hi": "दम आलू कश्मीरी",
    "price": 155,
    "star": false,
    "desc": "Stuffed baby potatoes slow-cooked in fennel & yogurt gravy.",
    "img": "/dishes/91.webp",
    "isCelebration": false
  },
  {
    "id": 92,
    "cat": "breads",
    "en": "Tandoori Roti Plain",
    "hi": "तंदूरी रोटी प्लेन",
    "price": 15,
    "star": false,
    "desc": "Whole wheat flatbread baked crisp in clay tandoor.",
    "img": "/dishes/92.webp",
    "isCelebration": false
  },
  {
    "id": 93,
    "cat": "breads",
    "en": "Tandoori Butter Roti",
    "hi": "तंदूरी बटर रोटी",
    "price": 20,
    "star": true,
    "desc": "Hot tandoori whole wheat roti brushed with Amul butter.",
    "img": "/dishes/93.webp",
    "isCelebration": false
  },
  {
    "id": 94,
    "cat": "breads",
    "en": "Plain Naan",
    "hi": "प्लेन नान",
    "price": 35,
    "star": false,
    "desc": "Soft leavened refined flour flatbread baked in tandoor.",
    "img": "/dishes/94.webp",
    "isCelebration": false
  },
  {
    "id": 95,
    "cat": "breads",
    "en": "Butter Naan",
    "hi": "बटर नान",
    "price": 45,
    "star": true,
    "desc": "Classic soft tandoori naan generously glazed with butter.",
    "img": "/dishes/95.webp",
    "isCelebration": false
  },
  {
    "id": 96,
    "cat": "breads",
    "en": "Garlic Cheese Naan",
    "hi": "गार्लिक चीज़ नान",
    "price": 65,
    "star": true,
    "desc": "Topped with minced roasted garlic, coriander & melted cheese.",
    "img": "/dishes/96.webp",
    "isCelebration": false
  },
  {
    "id": 97,
    "cat": "breads",
    "en": "Laccha Paratha Layered",
    "hi": "लच्छा पराठा",
    "price": 45,
    "star": false,
    "desc": "Multi-layered flaky whole wheat paratha brushed with ghee.",
    "img": "/dishes/97.webp",
    "isCelebration": false
  },
  {
    "id": 98,
    "cat": "breads",
    "en": "Aloo / Paneer Stuffed Kulcha",
    "hi": "पनीर स्टफ्ड कुलचा",
    "price": 65,
    "star": true,
    "desc": "Tandoori bread stuffed with spiced cottage cheese & herbs.",
    "img": "/dishes/98.webp",
    "isCelebration": false
  },
  {
    "id": 99,
    "cat": "breads",
    "en": "Assorted Bread Basket (5 Pcs)",
    "hi": "असॉर्टेड ब्रेड बास्केट",
    "price": 165,
    "star": true,
    "desc": "1 Butter Naan, 1 Garlic Naan, 1 Laccha Paratha, 1 Missi & 1 Butter Roti.",
    "img": "/dishes/99.webp",
    "isCelebration": false
  },
  {
    "id": 100,
    "cat": "thali",
    "en": "Deluxe Thali (Signature)",
    "hi": "डीलक्स थाली",
    "price": 200,
    "star": true,
    "desc": "Paneer Butter Masala, Dal Makhani, Mix Veg, Jeera Rice, 2 Butter Naan, Raita, Salad & Gulab Jamun.",
    "img": "/dishes/100.webp",
    "isCelebration": false
  },
  {
    "id": 101,
    "cat": "thali",
    "en": "Vansh 360 Maharaja Royal Thali",
    "hi": "वंश 360 महाराजा थाली",
    "price": 260,
    "star": true,
    "desc": "2 Paneer Dishes, Dal Makhani, Veg Pulao, 3 Assorted Breads, Boondi Raita, Papad, Salad & 2 Sweets.",
    "img": "/dishes/101.webp",
    "isCelebration": false
  },
  {
    "id": 102,
    "cat": "thali",
    "en": "Executive Weekday Lunch Thali",
    "hi": "एग्जीक्यूटिव लंच थाली",
    "price": 145,
    "star": true,
    "desc": "1 Paneer/Sabzi, Dal Tadka, Steamed Rice, 3 Tandoori Roti, Salad & Pickle.",
    "img": "/dishes/102.webp",
    "isCelebration": false
  },
  {
    "id": 103,
    "cat": "thali",
    "en": "Jain Satvik Special Thali (No Onion/Garlic)",
    "hi": "जैन सात्विक थाली",
    "price": 210,
    "star": false,
    "desc": "100% No-Onion No-Garlic Shahi Paneer, Dal, Sabzi, Rice, 2 Butter Roti & Sweet.",
    "img": "/dishes/103.webp",
    "isCelebration": false
  },
  {
    "id": 104,
    "cat": "thali",
    "en": "Kids Happy Meal Platter",
    "hi": "किड्स हैप्पी मील प्लैटर",
    "price": 135,
    "star": false,
    "desc": "Mini Cheese Pizza / Noodles, French Fries, Smiley & Choco Milkshake.",
    "img": "/dishes/104.webp",
    "isCelebration": false
  },
  {
    "id": 105,
    "cat": "biryani",
    "en": "Paneer Dum Biryani (Signature)",
    "hi": "पनीर दम बिरयानी",
    "price": 160,
    "star": true,
    "desc": "Long-grain basmati rice layered with marinated paneer, saffron & mint, served with raita.",
    "img": "/dishes/105.webp",
    "isCelebration": false
  },
  {
    "id": 106,
    "cat": "biryani",
    "en": "Hyderabadi Veg Dum Biryani",
    "hi": "हैदराबादी वेज दम बिरयानी",
    "price": 145,
    "star": true,
    "desc": "Aromatic spiced vegetable & basmati biryani slow-cooked on dum.",
    "img": "/dishes/106.webp",
    "isCelebration": false
  },
  {
    "id": 107,
    "cat": "biryani",
    "en": "Subz Handi Biryani with Raita",
    "hi": "सब्ज़ हांडी बिरयानी",
    "price": 155,
    "star": false,
    "desc": "Clay-pot sealed vegetable biryani served with chilled boondi raita.",
    "img": "/dishes/107.webp",
    "isCelebration": false
  },
  {
    "id": 108,
    "cat": "biryani",
    "en": "Kashmiri Dry Fruit Pulao",
    "hi": "कश्मीरी ड्राई फ्रूट पुलाव",
    "price": 150,
    "star": false,
    "desc": "Fragrant saffron basmati tossed with cashews, almonds & raisins.",
    "img": "/dishes/108.webp",
    "isCelebration": false
  },
  {
    "id": 109,
    "cat": "biryani",
    "en": "Green Peas & Paneer Pulao",
    "hi": "मटर पनीर पुलाव",
    "price": 130,
    "star": false,
    "desc": "Mildly spiced ghee-roasted basmati rice with paneer & green peas.",
    "img": "/dishes/109.webp",
    "isCelebration": false
  },
  {
    "id": 110,
    "cat": "biryani",
    "en": "Navratan Shahi Pulao",
    "hi": "नवरतन शाही पुलाव",
    "price": 145,
    "star": false,
    "desc": "Colorful medley of 9 vegetables, paneer & nuts in aromatic rice.",
    "img": "/dishes/110.webp",
    "isCelebration": false
  },
  {
    "id": 111,
    "cat": "rice",
    "en": "Steamed Basmati Rice",
    "hi": "स्टीम्ड बासमती राइस",
    "price": 85,
    "star": false,
    "desc": "Fluffy aromatic long-grain basmati rice.",
    "img": "/dishes/111.webp",
    "isCelebration": false
  },
  {
    "id": 112,
    "cat": "rice",
    "en": "Jeera Rice Ghee Tadka",
    "hi": "जीरा राइस",
    "price": 105,
    "star": true,
    "desc": "Basmati rice tempered with roasted cumin seeds & fresh coriander.",
    "img": "/dishes/112.webp",
    "isCelebration": false
  },
  {
    "id": 113,
    "cat": "rice",
    "en": "Veg Fried Rice",
    "hi": "वेज फ्राइड राइस",
    "price": 115,
    "star": false,
    "desc": "Wok-tossed basmati rice with finely diced crunchy veggies.",
    "img": "/dishes/113.webp",
    "isCelebration": false
  },
  {
    "id": 114,
    "cat": "rice",
    "en": "Paneer Schezwan Fried Rice",
    "hi": "पनीर शेज़वान फ्राइड राइस",
    "price": 135,
    "star": true,
    "desc": "Spicy Schezwan-tossed rice with golden paneer cubes.",
    "img": "/dishes/114.webp",
    "isCelebration": false
  },
  {
    "id": 115,
    "cat": "rice",
    "en": "Burnt Garlic Corn Fried Rice",
    "hi": "बर्न्ट गार्लिक कॉर्न राइस",
    "price": 125,
    "star": false,
    "desc": "Infused with crispy golden garlic chips & sweet corn.",
    "img": "/dishes/115.webp",
    "isCelebration": false
  },
  {
    "id": 116,
    "cat": "raita",
    "en": "Boondi Raita Roasted Jeera",
    "hi": "बूंदी रायता",
    "price": 55,
    "star": true,
    "desc": "Chilled whipped curd with crispy gram-flour pearls & cumin.",
    "img": "/dishes/116.webp",
    "isCelebration": false
  },
  {
    "id": 117,
    "cat": "raita",
    "en": "Mix Veg Cucumber Raita",
    "hi": "मिक्स वेज रायता",
    "price": 60,
    "star": false,
    "desc": "Fresh cucumber, tomato & onion folded into creamy yogurt.",
    "img": "/dishes/117.webp",
    "isCelebration": false
  },
  {
    "id": 118,
    "cat": "raita",
    "en": "Pineapple Sweet & Tangy Raita",
    "hi": "पाइनएप्पल रायता",
    "price": 75,
    "star": false,
    "desc": "Chilled creamy yogurt studded with juicy pineapple tidbits.",
    "img": "/dishes/118.webp",
    "isCelebration": false
  },
  {
    "id": 119,
    "cat": "raita",
    "en": "Green Garden Fresh Salad",
    "hi": "ग्रीन गार्डन सलाद",
    "price": 50,
    "star": false,
    "desc": "Crisp cucumber, tomato, carrot, beetroot & lemon wedges.",
    "img": "/dishes/119.webp",
    "isCelebration": false
  },
  {
    "id": 120,
    "cat": "raita",
    "en": "Roasted / Fried Papad (2 Pcs)",
    "hi": "रोस्टेड / फ्राइड पापड़",
    "price": 25,
    "star": false,
    "desc": "Crispy urad dal papad served with mint chutney.",
    "img": "/dishes/120.webp",
    "isCelebration": false
  },
  {
    "id": 121,
    "cat": "raita",
    "en": "Masala Papad (2 Pcs)",
    "hi": "मसाला पापड़",
    "price": 45,
    "star": true,
    "desc": "Crispy papad topped with spiced onion, tomato, coriander & sev.",
    "img": "/dishes/121.webp",
    "isCelebration": false
  },
  {
    "id": 122,
    "cat": "shakes",
    "en": "Dairy Milk Chocolate Thick Shake",
    "hi": "डेयरी मिल्क चॉकलेट शेक",
    "price": 115,
    "star": true,
    "desc": "Blended with real Cadbury Dairy Milk, vanilla ice cream & choco drizzle.",
    "img": "/dishes/122.webp",
    "isCelebration": false
  },
  {
    "id": 123,
    "cat": "shakes",
    "en": "Oreo Cookie Crunch Shake",
    "hi": "ओरियो कुकी क्रंच शेक",
    "price": 110,
    "star": true,
    "desc": "Crushed Oreo biscuits blended thick with creamy milk & ice cream.",
    "img": "/dishes/123.webp",
    "isCelebration": false
  },
  {
    "id": 124,
    "cat": "shakes",
    "en": "Classic Cold Coffee with Ice Cream",
    "hi": "क्लासिक कोल्ड कॉफी",
    "price": 95,
    "star": true,
    "desc": "Rich whipped espresso cold coffee topped with a vanilla scoop.",
    "img": "/dishes/124.webp",
    "isCelebration": false
  },
  {
    "id": 125,
    "cat": "shakes",
    "en": "KitKat Hazelnut Thick Shake",
    "hi": "किटकैट हेज़लनट शेक",
    "price": 120,
    "star": false,
    "desc": "Crunchy KitKat wafers & hazelnut cocoa blended into a thick shake.",
    "img": "/dishes/125.webp",
    "isCelebration": false
  },
  {
    "id": 126,
    "cat": "shakes",
    "en": "Fresh Strawberry Cream Shake",
    "hi": "स्ट्रॉबेरी क्रीम शेक",
    "price": 100,
    "star": false,
    "desc": "Sweet strawberry crush blended with chilled milk & cream.",
    "img": "/dishes/126.webp",
    "isCelebration": false
  },
  {
    "id": 127,
    "cat": "shakes",
    "en": "Alphonso Mango Mastani Shake",
    "hi": "अल्फांसो मैंगो शेक",
    "price": 105,
    "star": false,
    "desc": "Thick mango shake crowned with dry fruits & ice cream.",
    "img": "/dishes/127.webp",
    "isCelebration": false
  },
  {
    "id": 128,
    "cat": "shakes",
    "en": "Butterscotch Caramel Crunch Shake",
    "hi": "बटरस्कॉच क्रंच शेक",
    "price": 100,
    "star": false,
    "desc": "Caramel praline nuts blended with creamy butterscotch ice cream.",
    "img": "/dishes/128.webp",
    "isCelebration": false
  },
  {
    "id": 129,
    "cat": "mocktails",
    "en": "Classic Virgin Mint Mojito",
    "hi": "वर्जिन मिंट मोहितो",
    "price": 85,
    "star": true,
    "desc": "Fresh crushed mint leaves, lime wedges, sparkling soda & ice.",
    "img": "/dishes/129.webp",
    "isCelebration": false
  },
  {
    "id": 130,
    "cat": "mocktails",
    "en": "Blue Lagoon Citrus Cooler",
    "hi": "ब्लू लगून कूलर",
    "price": 90,
    "star": true,
    "desc": "Vibrant blue curacao syrup with zesty lemon & chilled fizz.",
    "img": "/dishes/130.webp",
    "isCelebration": false
  },
  {
    "id": 131,
    "cat": "mocktails",
    "en": "Watermelon Mint Fizz",
    "hi": "वाटरमेलन मिंट फिज़",
    "price": 90,
    "star": false,
    "desc": "Refreshing watermelon juice with garden mint & lime.",
    "img": "/dishes/131.webp",
    "isCelebration": false
  },
  {
    "id": 132,
    "cat": "mocktails",
    "en": "Green Apple Sparkler",
    "hi": "ग्रीन एप्पल स्पार्कलर",
    "price": 95,
    "star": false,
    "desc": "Crisp tangy green apple refresher served frosty cold.",
    "img": "/dishes/132.webp",
    "isCelebration": false
  },
  {
    "id": 133,
    "cat": "mocktails",
    "en": "Fresh Lime Soda (Sweet / Salted)",
    "hi": "फ्रेश लाइम सोडा",
    "price": 55,
    "star": false,
    "desc": "Freshly squeezed lemon juice with chilled sparkling soda.",
    "img": "/dishes/133.webp",
    "isCelebration": false
  },
  {
    "id": 134,
    "cat": "mocktails",
    "en": "Masala Kala Khatta Cooler",
    "hi": "मसाला काला खट्टा कूलर",
    "price": 80,
    "star": false,
    "desc": "Tangy Indian jamun-spice mocktail with chaat masala rim.",
    "img": "/dishes/134.webp",
    "isCelebration": false
  },
  {
    "id": 135,
    "cat": "beverages",
    "en": "Kulhad Masala Chai",
    "hi": "कुल्हड़ मसाला चाय",
    "price": 30,
    "star": true,
    "desc": "Aromatic ginger-cardamom tea served in an earthy clay kulhad.",
    "img": "/dishes/135.webp",
    "isCelebration": false
  },
  {
    "id": 136,
    "cat": "beverages",
    "en": "Hot Cappuccino / Espresso Coffee",
    "hi": "हॉट कैपुचीनो कॉफी",
    "price": 55,
    "star": false,
    "desc": "Freshly brewed frothy hot milk coffee dusted with cocoa.",
    "img": "/dishes/136.webp",
    "isCelebration": false
  },
  {
    "id": 137,
    "cat": "beverages",
    "en": "Agra Special Malai Lassi",
    "hi": "आगरा स्पेशल मलाई लस्सी",
    "price": 70,
    "star": true,
    "desc": "Thick churned sweet yogurt topped with rich malai & dry fruits.",
    "img": "/dishes/137.webp",
    "isCelebration": false
  },
  {
    "id": 138,
    "cat": "beverages",
    "en": "Mango Kesar Lassi",
    "hi": "मैंगो केसर लस्सी",
    "price": 80,
    "star": false,
    "desc": "Creamy mango-saffron yogurt drink garnished with pistachios.",
    "img": "/dishes/138.webp",
    "isCelebration": false
  },
  {
    "id": 139,
    "cat": "beverages",
    "en": "Badam Kesar Hot Milk",
    "hi": "बादाम केसर हॉट मिल्क",
    "price": 65,
    "star": false,
    "desc": "Warm saffron-almond milk enriched with cardamom.",
    "img": "/dishes/139.webp",
    "isCelebration": false
  },
  {
    "id": 140,
    "cat": "beverages",
    "en": "Packaged Mineral Water (1 Ltr)",
    "hi": "मिनरल वॉटर (1 लीटर)",
    "price": 20,
    "star": false,
    "desc": "Chilled sealed drinking water bottle.",
    "img": "/dishes/140.webp",
    "isCelebration": false
  },
  {
    "id": 141,
    "cat": "sweets",
    "en": "Hot Gulab Jamun (2 Pcs)",
    "hi": "गरमागरम गुलाब जामुन",
    "price": 55,
    "star": true,
    "desc": "Soft khoya dumplings soaked in warm cardamom-rose sugar syrup.",
    "img": "/dishes/141.webp",
    "isCelebration": false
  },
  {
    "id": 142,
    "cat": "sweets",
    "en": "Gajar Ka Halwa Desi Ghee (Seasonal)",
    "hi": "गाजर का हलवा देसी घी",
    "price": 85,
    "star": true,
    "desc": "Slow-cooked red carrots in pure ghee, khoya & roasted cashews.",
    "img": "/dishes/142.webp",
    "isCelebration": false
  },
  {
    "id": 143,
    "cat": "sweets",
    "en": "Moong Dal Halwa Royal",
    "hi": "मूंग दाल हलवा",
    "price": 90,
    "star": false,
    "desc": "Rich golden lentil halwa roasted in desi ghee with almonds.",
    "img": "/dishes/143.webp",
    "isCelebration": false
  },
  {
    "id": 144,
    "cat": "sweets",
    "en": "Rasmalai Chilled Saffron (2 Pcs)",
    "hi": "रसमलाई (2 पीस)",
    "price": 75,
    "star": true,
    "desc": "Soft cottage cheese patties soaked in chilled saffron-pistachio milk.",
    "img": "/dishes/144.webp",
    "isCelebration": false
  },
  {
    "id": 145,
    "cat": "sweets",
    "en": "Vanilla / Chocolate Ice Cream (2 Scoops)",
    "hi": "आइसक्रीम (2 स्कूप)",
    "price": 65,
    "star": false,
    "desc": "Creamy eggless ice cream scoops with chocolate sauce.",
    "img": "/dishes/145.webp",
    "isCelebration": false
  },
  {
    "id": 146,
    "cat": "cakes",
    "en": "Royal Chocolate Truffle Eggless Cake (500g)",
    "hi": "रॉयल चॉकलेट ट्रफल केक (500g)",
    "price": 380,
    "star": true,
    "desc": "100% Eggless dark Belgian chocolate ganache cake with custom name.",
    "img": "/dishes/146.webp",
    "isCelebration": true
  },
  {
    "id": 147,
    "cat": "cakes",
    "en": "Classic Black Forest Cherry Cake (500g)",
    "hi": "ब्लैक फॉरेस्ट केक (500g)",
    "price": 350,
    "star": true,
    "desc": "100% Eggless chocolate sponge layered with whipped cream & cherries.",
    "img": "/dishes/147.webp",
    "isCelebration": true
  },
  {
    "id": 148,
    "cat": "cakes",
    "en": "Fresh Pineapple Cream Eggless Cake (500g)",
    "hi": "पाइनएप्पल क्रीम केक (500g)",
    "price": 320,
    "star": false,
    "desc": "Light vanilla sponge with juicy pineapple chunks & fresh cream.",
    "img": "/dishes/148.webp",
    "isCelebration": true
  },
  {
    "id": 149,
    "cat": "cakes",
    "en": "Butterscotch Caramel Crunch Cake (500g)",
    "hi": "बटरस्कॉच क्रंच केक (500g)",
    "price": 360,
    "star": false,
    "desc": "100% Eggless caramel-infused cream cake topped with nougat crunch.",
    "img": "/dishes/149.webp",
    "isCelebration": true
  },
  {
    "id": 150,
    "cat": "cakes",
    "en": "Red Velvet Cream Cheese Cake (500g)",
    "hi": "रेड वेलवेट केक (500g)",
    "price": 440,
    "star": true,
    "desc": "Velvety crimson sponge layered with rich white cream frosting.",
    "img": "/dishes/150.webp",
    "isCelebration": true
  },
  {
    "id": 151,
    "cat": "cakes",
    "en": "1 Kg Grand Celebration Tier Cake (Eggless)",
    "hi": "1 Kg ग्रैंड सेलिब्रेशन केक",
    "price": 699,
    "star": true,
    "desc": "100% Eggless 1 Kg party centerpiece cake—choice of Choco/Pineapple/Butterscotch.",
    "img": "/dishes/151.webp",
    "isCelebration": true
  },
  {
    "id": 152,
    "cat": "cakes",
    "en": "Choco Lava Hot Molten Cake (1 Pc)",
    "hi": "चोको लावा केक",
    "price": 85,
    "star": false,
    "desc": "Warm chocolate cake with an oozing molten fudge center.",
    "img": "/dishes/152.webp",
    "isCelebration": true
  },
  {
    "id": 153,
    "cat": "biscuit_cakes",
    "en": "Oreo Choco Cream Biscuit Cake (450g)",
    "hi": "ओरियो बिस्किट केक (450g)",
    "price": 290,
    "star": true,
    "desc": "Freshly baked 100% eggless Oreo biscuit fudge cake with choco chips.",
    "img": "/dishes/153.webp",
    "isCelebration": true
  },
  {
    "id": 154,
    "cat": "biscuit_cakes",
    "en": "Bourbon Dark Biscuit Cake (450g)",
    "hi": "बॉर्बन बिस्किट केक (450g)",
    "price": 280,
    "star": true,
    "desc": "Rich dark chocolate Bourbon biscuit cake glazed with silky ganache.",
    "img": "/dishes/154.webp",
    "isCelebration": true
  },
  {
    "id": 155,
    "cat": "biscuit_cakes",
    "en": "Parle-G & Choco Nut Biscuit Cake (400g)",
    "hi": "पार्ले-जी चोको नट बिस्किट केक",
    "price": 240,
    "star": false,
    "desc": "Nostalgic homestyle roasted biscuit & cocoa cake topped with almonds.",
    "img": "/dishes/155.webp",
    "isCelebration": true
  },
  {
    "id": 156,
    "cat": "biscuit_cakes",
    "en": "Chocolate Truffle Pastry (1 Pc)",
    "hi": "चॉकलेट ट्रफल पेस्ट्री",
    "price": 65,
    "star": true,
    "desc": "100% Eggless layered chocolate ganache pastry slice.",
    "img": "/dishes/156.webp",
    "isCelebration": true
  },
  {
    "id": 157,
    "cat": "biscuit_cakes",
    "en": "Black Forest & Pineapple Pastry Combo (2 Pcs)",
    "hi": "पेस्ट्री कॉम्बो (2 पीस)",
    "price": 110,
    "star": false,
    "desc": "1 Black Forest + 1 Pineapple fresh eggless cream pastry.",
    "img": "/dishes/157.webp",
    "isCelebration": true
  },
  {
    "id": 158,
    "cat": "biscuit_cakes",
    "en": "Oreo & KitKat Jar Cake (250ml)",
    "hi": "ओरियो किटकैट जार केक",
    "price": 120,
    "star": true,
    "desc": "Layered eggless chocolate sponge, whipped cream & Oreo crumble in a jar.",
    "img": "/dishes/158.webp",
    "isCelebration": true
  },
  {
    "id": 159,
    "cat": "dairymilk",
    "en": "Cadbury Dairy Milk Silk Bubbly (120g)",
    "hi": "डेयरी मिल्क सिल्क बबली",
    "price": 180,
    "star": true,
    "desc": "Creamy aerated milk chocolate bar—perfect birthday gift add-on.",
    "img": "/dishes/159.webp",
    "isCelebration": true
  },
  {
    "id": 160,
    "cat": "dairymilk",
    "en": "Cadbury Dairy Milk Silk Roast Almond (143g)",
    "hi": "डेयरी मिल्क सिल्क रोस्ट आल्मंड",
    "price": 195,
    "star": true,
    "desc": "Smooth Dairy Milk Silk loaded with crunchy roasted almonds.",
    "img": "/dishes/160.webp",
    "isCelebration": true
  },
  {
    "id": 161,
    "cat": "dairymilk",
    "en": "Cadbury Dairy Milk Family Pack (130g)",
    "hi": "डेयरी मिल्क फैमिली पैक",
    "price": 115,
    "star": true,
    "desc": "Classic creamy Cadbury Dairy Milk sharing bar.",
    "img": "/dishes/161.webp",
    "isCelebration": true
  },
  {
    "id": 162,
    "cat": "dairymilk",
    "en": "Cadbury Celebrations Rich Dry Fruit Gift Box",
    "hi": "कैडबरी सेलिब्रेशन्स गिफ्ट बॉक्स",
    "price": 250,
    "star": true,
    "desc": "Assorted festive & birthday chocolate gift pack.",
    "img": "/dishes/162.webp",
    "isCelebration": true
  },
  {
    "id": 163,
    "cat": "dairymilk",
    "en": "Dairy Milk Silk Oreo Red Velvet (130g)",
    "hi": "डेयरी मिल्क सिल्क ओरियो",
    "price": 190,
    "star": false,
    "desc": "Creamy Silk chocolate filled with crunchy Oreo cookie bits.",
    "img": "/dishes/163.webp",
    "isCelebration": true
  },
  {
    "id": 164,
    "cat": "dairymilk",
    "en": "Ferrero Rocher & Dairy Milk Bouquet Pack",
    "hi": "चॉकलेट बर्थडे बुके पैक",
    "price": 399,
    "star": true,
    "desc": "Gift-wrapped chocolate hamper with Dairy Milk Silk & truffles.",
    "img": "/dishes/164.webp",
    "isCelebration": true
  },
  {
    "id": 165,
    "cat": "birthday_store",
    "en": "Full Birthday Decoration Combo Kit (60 Pcs)",
    "hi": "फुल बर्थडे डेकोरेशन किट (60 पीस)",
    "price": 299,
    "star": true,
    "desc": "Happy Birthday foil banner, 40 metallic balloons, arch tape, glue dots & curtain.",
    "img": "/dishes/165.webp",
    "isCelebration": true
  },
  {
    "id": 166,
    "cat": "birthday_store",
    "en": "Sparkle Candle, Magic Relighting Candles & Knife Set",
    "hi": "स्पार्कल कैंडल व नाइफ सेट",
    "price": 75,
    "star": true,
    "desc": "12cm golden fountain sparkle candle, 10 magic candles & cake server knife.",
    "img": "/dishes/166.webp",
    "isCelebration": true
  },
  {
    "id": 167,
    "cat": "birthday_store",
    "en": "Party Popper Confetti Cannon (2 Pcs)",
    "hi": "पार्टी पॉपर (2 पीस)",
    "price": 110,
    "star": true,
    "desc": "Twist-action golden & colorful foil confetti poppers for cake cutting.",
    "img": "/dishes/167.webp",
    "isCelebration": true
  },
  {
    "id": 168,
    "cat": "birthday_store",
    "en": "Birthday King/Queen Crown & Sash Set",
    "hi": "बर्थडे क्राउन व सैश सेट",
    "price": 130,
    "star": true,
    "desc": "Metallic Birthday Girl/Boy satin sash with sparkling rhinestone crown.",
    "img": "/dishes/168.webp",
    "isCelebration": true
  },
  {
    "id": 169,
    "cat": "birthday_store",
    "en": "Snow Spray & Party Ribbon Pack (2 Cans)",
    "hi": "स्नो स्प्रे व रिबन पैक",
    "price": 120,
    "star": false,
    "desc": "Safe party foam snow spray cans + 6 curly ribbon rolls.",
    "img": "/dishes/169.webp",
    "isCelebration": true
  },
  {
    "id": 170,
    "cat": "birthday_store",
    "en": "LED Fairy Lights & Foil Number Balloon",
    "hi": "LED फेयरी लाइट व नंबर बलून",
    "price": 149,
    "star": true,
    "desc": "Warm white 10m LED string light + 32-inch golden foil age balloon.",
    "img": "/dishes/170.webp",
    "isCelebration": true
  },
  {
    "id": 171,
    "cat": "birthday_store",
    "en": "Birthday Party Caps, Masks & Plates (10 Guests)",
    "hi": "बर्थडे कैप व प्लेट सेट (10 गेस्ट)",
    "price": 135,
    "star": false,
    "desc": "10 cone party hats, eye masks, disposable plates, cups & spoons.",
    "img": "/dishes/171.webp",
    "isCelebration": true
  },
  {
    "id": 172,
    "cat": "birthday_store",
    "en": "Grand Royal Birthday Mega Box (All-in-One)",
    "hi": "ग्रैंड रॉयल बर्थडे मेगा बॉक्स",
    "price": 599,
    "star": true,
    "desc": "60-Pc Decor Kit + 2 Party Poppers + Sparkle Candle + Crown/Sash + Snow Spray + LED Lights.",
    "img": "/dishes/172.webp",
    "isCelebration": true
  },
  {
    "id": 173,
    "cat": "party_combos",
    "en": "Birthday Celebration Complete Pack (Cake + Decor + Snacks)",
    "hi": "बर्थडे सेलिब्रेशन कम्प्लीट पैक",
    "price": 899,
    "star": true,
    "desc": "500g Eggless Choco Cake + 60-Pc Birthday Decor + Sparkle Candle + 8\" Paneer Pizza + 2 Shakes.",
    "img": "/dishes/173.webp",
    "isCelebration": true
  },
  {
    "id": 174,
    "cat": "party_combos",
    "en": "Dairy Milk + Biscuit Cake + Popper Surprise Combo",
    "hi": "डेयरी मिल्क + बिस्किट केक कॉम्बो",
    "price": 499,
    "star": true,
    "desc": "450g Oreo Biscuit Cake + Dairy Milk Silk + Party Popper + Sparkle Candle.",
    "img": "/dishes/174.webp",
    "isCelebration": true
  },
  {
    "id": 175,
    "cat": "party_combos",
    "en": "Vansh Family Feast Pack (Serves 4)",
    "hi": "वंश फैमिली फीस्ट पैक (4 लोग)",
    "price": 599,
    "star": true,
    "desc": "Paneer Butter Masala, Dal Makhani, Mix Veg, 8 Butter Roti, Jeera Rice, Raita & 4 Gulab Jamun.",
    "img": "/dishes/175.webp",
    "isCelebration": false
  },
  {
    "id": 176,
    "cat": "party_combos",
    "en": "Student & Youth Snack Party Box",
    "hi": "स्टूडेंट स्नैक पार्टी बॉक्स",
    "price": 349,
    "star": true,
    "desc": "8\" Margherita Pizza + 2 Aloo Tikki Burgers + 8 Veg Momos + 2 Cold Coffees.",
    "img": "/dishes/176.webp",
    "isCelebration": false
  },
  {
    "id": 177,
    "cat": "party_combos",
    "en": "Kitty Party / Ring Ceremony Per-Plate Package (Min 20)",
    "hi": "किटी पार्टी / रिंग सेरेमनी पैकेज",
    "price": 299,
    "star": true,
    "desc": "2 Welcome Drinks, 2 Starters, 2 Main Course, Dal, Rice, Assorted Breads & 1 Dessert (Per Plate).",
    "img": "/dishes/177.webp",
    "isCelebration": false
  },
  {
    "id": 178,
    "cat": "party_combos",
    "en": "Office / School Group Meal Box (Per Box)",
    "hi": "ऑफिस / स्कूल ग्रुप मील बॉक्स",
    "price": 130,
    "star": false,
    "desc": "Paneer Sabzi, Dal Fry, Jeera Rice, 3 Roti, Pickle & Sweet in spill-safe meal box.",
    "img": "/dishes/178.webp",
    "isCelebration": false
  },
  {
    "id": 179,
    "cat": "chaat",
    "en": "Aloo Tikki Chole Chaat",
    "hi": "आलू टिक्की छोले चाट",
    "price": 70,
    "star": true,
    "desc": "Crispy Agra potato patties topped with spicy chole, curd & tamarind chutney.",
    "img": "/dishes/179.webp",
    "isCelebration": false
  },
  {
    "id": 180,
    "cat": "shakes",
    "en": "Rose Gulkand Falooda Shake",
    "hi": "रोज़ गुलकंद फालूदा शेक",
    "price": 115,
    "star": false,
    "desc": "Chilled rose milk shake layered with sabja seeds, vermicelli & rabri.",
    "img": "/dishes/180.webp",
    "isCelebration": false
  },
  {
    "id": 181,
    "cat": "birthday_store",
    "en": "Happy Birthday Foil Curtain & Balloon Arch Set",
    "hi": "हैप्पी बर्थडे फॉयल कर्टेन सेट",
    "price": 180,
    "star": true,
    "desc": "Metallic shimmer backdrop curtain with 30 pastel balloons & ribbon.",
    "img": "/dishes/181.webp",
    "isCelebration": true
  }
];

export const MENU_BY_ID: Map<number, MenuItem> = new Map(
  MENU_ITEMS.map((item) => [item.id, item])
);
