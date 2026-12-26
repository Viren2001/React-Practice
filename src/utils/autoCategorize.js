// Comma-separated words and phrases per category. Matching is on whole words (a plural "s" or
// "es" is fine) and the longest match wins, so "uber eats" beats "uber" and "dog food" beats "food".
// Each keyword belongs to one category only.
const KEYWORDS = {
  Food: `
    food, meal, breakfast, brunch, lunch, dinner, supper, snack, tiffin, thali, mess fees, canteen, street food,
    hotel food, restaurant, cafe, dhaba, bakery, food court, takeaway, takeout, coffee, cappuccino, latte, tea, chai,
    juice, lassi, milkshake, smoothie, soda, coke, coca cola, pepsi, cold drink, soft drink, drink, pizza, burger,
    sandwich, pasta, noodles, chowmein, maggi, momo, fries, french fries, wrap, frankie, kebab, shawarma, taco, burrito,
    sushi, ramen, steak, fried chicken, salad, soup, biryani, pulao, fried rice, dosa, masala dosa, idli, vada, vada pav,
    pav bhaji, dabeli, samosa, kachori, pakora, bhajiya, pani puri, golgappa, chaat, bhel, sev puri, chole bhature,
    paratha, naan, paneer tikka, tandoori, butter chicken, dhokla, khaman, fafda, jalebi, poha, upma, ice cream,
    icecream, kulfi, cake, pastry, donut, doughnut, dessert, sweets, mithai, gulab jamun, chocolate, chocolate bar,
    cookie, swiggy, zomato, eatsure, uber eats, ubereats, doordash, grubhub, deliveroo, just eat, starbucks,
    mcdonalds, mcdonald, mcd, kfc, burger king, dominos, domino, pizza hut, subway, taco bell, wendys, chipotle,
    dunkin, dunkin donuts, krispy kreme, baskin robbins, cafe coffee day, ccd, barista, third wave coffee, blue tokai,
    chaayos, chai point, haldiram, haldirams, bikanervala, barbeque nation, behrouz, faasos, wow momo, la pinoz, theobroma,
    naturals ice cream, havmor, tim hortons, five guys, papa johns, nandos`,
  Groceries: `
    grocery, groceries, supermarket, hypermarket, kirana, provision store, ration, vegetable, veggies, sabzi, sabji,
    fruit, apple, banana, mango, orange, grapes, potato, tomato, onion, carrot, milk, doodh, curd, dahi, paneer, cheese, butter,
    ghee, buttermilk, chaas, yogurt, egg, bread, rice, chawal, atta, flour, maida, dal, lentils, pulses, besan, sugar,
    salt, spices, masala, cooking oil, mustard oil, sunflower oil, olive oil, tea powder, coffee powder, biscuit,
    cereal, oats, dry fruits, almonds, cashew, chicken, mutton, meat, fish, prawns, seafood, water bottle, mineral water,
    bisleri, water can, detergent, dishwash, dish soap, toilet paper, tissue paper, garbage bags, surf excel, vim bar,
    bigbasket, big basket, blinkit, grofers, zepto, instamart, swiggy instamart, dunzo, dmart, d mart, jiomart,
    amazon fresh, reliance fresh, reliance smart, smart bazaar, big bazaar, more supermarket, spencers, natures basket,
    star bazaar, licious, freshtohome, country delight, amul, mother dairy, dairy, walmart, whole foods, costco,
    trader joes, aldi, lidl, kroger, tesco, sainsburys, asda, safeway, publix, instacart`,
  Transport: `
    transport, uber, ola, ola cabs, rapido, lyft, blusmart, namma yatri, indrive, grab, bolt, cab, taxi, auto, autorickshaw,
    rickshaw, riksha, rikshaw, e rickshaw, bus, bus pass, bus ticket, brts, bmtc, train, train ticket, local train,
    metro, metro card, metro recharge, tram, ferry, commute, ride, fuel, petrol, petrol pump, diesel, gas, gasoline, cng,
    ev charging, ev charge, indian oil, iocl, bharat petroleum, bpcl, hindustan petroleum, hpcl, nayara, shell, mobil, exxon,
    chevron, parking, parking lot, toll, toll tax, bridge toll, fastag, car, bike, scooter, scooty, activa, motorcycle,
    bicycle, car wash, bike wash, car service, bike service, car servicing, bike servicing, scooter service, car repair,
    bike repair, garage, mechanic, puncture, tyre, tire, engine oil, oil change, car battery, bike battery, helmet,
    puc, pollution certificate, driving licence, driving license, car rental, bike rental, zoomcar, yulu, bounce`,
  Travel: `
    travel, trip, vacation, holiday, tour, tourism, flight, flight ticket, air ticket, airline, airport, airfare,
    indigo, air india, akasa, spicejet, vistara, emirates, qatar airways, lufthansa, british airways, delta, ryanair,
    easyjet, irctc, redbus, intercity bus, hotel, hotel booking, hotel room, hostel booking, resort, homestay, guest house, villa,
    airbnb, oyo, zostel, makemytrip, make my trip, goibibo, cleartrip, yatra, ixigo, easemytrip, agoda, booking com,
    expedia, tripadvisor, trivago, visa fee, visa application, passport, luggage, suitcase, trolley bag, travel insurance,
    cruise, trek, trekking, camping, sightseeing, taj hotel, marriott, hilton, hyatt, forex, darshan`,
  Shopping: `
    shopping, amazon, flipkart, myntra, ajio, meesho, snapdeal, tata cliq, shopsy, ebay, etsy, aliexpress, temu, shein,
    mall, clothes, clothing, garment, shirt, t shirt, tshirt, jeans, trousers, pants, shorts, kurta, kurti, saree, sari, lehenga,
    dress, jacket, hoodie, sweater, innerwear, socks, tailor, stitching, shoes, sneakers, sandals, slippers, chappal,
    footwear, bata, bag, handbag, backpack, wallet, belt, watch, sunglasses, spectacles, jewellery, jewelry, earrings,
    zara, h&m, uniqlo, westside, zudio, pantaloons, max fashion, lifestyle store, shoppers stop, reliance trends, levis,
    nike, adidas, puma, reebok, skechers, decathlon, titan, fastrack, lenskart, electronics, gadget, smartphone,
    iphone, new phone, mobile phone, mobile cover, phone case, phone cover, screen guard, phone repair, mobile repair,
    laptop repair, laptop, tablet, ipad, headphones, earphones, earbuds, airpods, speaker, charger, power bank, smartwatch,
    camera, television, tv, apple store, croma, reliance digital, vijay sales, best buy, target, macys, tk maxx`,
  Bills: `
    bill, utility, utilities, electricity, electricity bill, light bill, current bill, power bill, water, water bill,
    gas bill, gas cylinder, lpg, lpg cylinder, cylinder, piped gas, internet, wifi, wi fi, broadband, fiber, fibre,
    phone bill, mobile, mobile bill, postpaid, prepaid, recharge, mobile recharge, dth, dth recharge, tata play, tata sky, dish tv,
    cable tv, landline, jio, jiofiber, airtel, vodafone, vi recharge, bsnl, act fibernet, hathway, adani gas,
    adani electricity, tata power, torrent power, bescom, msedcl, mahanagar gas, indraprastha gas, verizon, at&t,
    t mobile, xfinity, comcast, insurance, insurance premium, car insurance, bike insurance, health insurance,
    life insurance, term insurance, lic, lic premium, policybazaar, tax, income tax, gst, fine, challan, traffic challan,
    penalty, late fee, bank charges, atm charges, annual fee`,
  Subscriptions: `
    subscription, netflix, spotify, amazon prime, prime video, prime membership, hotstar, jiohotstar, jiocinema, disney plus,
    disney hotstar, sony liv, sonyliv, zee5, hulu, hbo max, apple music, apple tv, apple one, youtube premium,
    youtube music, gaana, jiosaavn, wynk, audible, kindle unlimited, icloud, google one, google drive storage, dropbox,
    chatgpt, claude, gemini, github copilot, canva, adobe, photoshop, notion, microsoft 365, office 365, xbox game pass,
    playstation plus, crunchyroll, linkedin premium, x premium, patreon, membership, swiggy one, zomato gold, newspaper,
    magazine, vpn, domain renewal, web hosting`,
  Entertainment: `
    entertainment, movie, movie ticket, film, cinema, theater, theatre, multiplex, pvr, inox, imax, bookmyshow, concert,
    live show, standup comedy, comedy show, event ticket, festival, garba pass, navratri pass, game, gaming, video game, steam,
    playstation, ps4, ps5, xbox, nintendo, pubg, bgmi, free fire, valorant, twitch, youtube, bowling, arcade, snooker,
    billiards, pool table, amusement park, theme park, water park, waterpark, zoo, museum, exhibition, circus, disney,
    disneyland, party, club, nightclub, pub, bar, beer, wine, whisky, whiskey, vodka, rum, alcohol, liquor, daru,
    hookah, cigarette, picnic, cricket match, match ticket, ipl ticket, turf, box cricket`,
  Health: `
    health, doctor, doctor fees, physician, consultation, hospital, clinic, medical, medical store, medicine, dawai,
    dava, tablets medicine, pharmacy, chemist, syrup, injection, vaccine, vaccination, bandage, first aid, thermometer,
    dentist, dental, tooth, root canal, eye test, eye checkup, optician, contact lens, blood test, lab test, xray, x ray, mri,
    ct scan, sonography, ultrasound, checkup, surgery, operation, physiotherapy, physiotherapist, therapy, therapist,
    counselling, ayurvedic, homeopathy, vitamins, supplement, protein powder, whey protein, apollo pharmacy, apollo,
    medplus, netmeds, pharmeasy, tata 1mg, 1mg, practo, cvs, walgreens, gym, gym membership, fitness, yoga, zumba,
    crossfit, swimming, personal trainer, gym training, cult fit, cultfit`,
  "Personal Care": `
    personal care, salon, saloon, parlour, parlor, beauty parlour, barber, haircut, hair cut, hair color, hair spa,
    hair oil, shaving, shave, razor, trimmer, gillette, beard, spa, massage, facial, waxing, threading, manicure,
    pedicure, nail art, mehndi, makeup, cosmetics, lipstick, kajal, skincare, skin care, face wash, facewash,
    moisturizer, sunscreen, lotion, cream, shampoo, conditioner, soap, body wash, toothpaste, toothbrush, colgate, deodorant, deo,
    perfume, sanitary pads, whisper pads, tampons, nykaa, purplle, mamaearth, sephora, urban company, lakme,
    laundry, dry cleaning, dry clean, ironing`,
  Education: `
    education, school, school fees, school bus, school bag, college, college fees, university, course, online course,
    class, classes, coaching, tuition, tuition fees, tutor, training, workshop, exam, exam fee, exam form, admission, semester,
    textbook, book, notebook, pen, pencil, stationery, stationary, xerox, photocopy, printout, library, certification, degree,
    hostel fees, uniform, udemy, coursera, skillshare, edx, unacademy, byjus, physics wallah, vedantu, upgrad, duolingo, neet, jee, ielts,
    toefl, gate exam`,
  Housing: `
    housing, rent, house rent, room rent, flat rent, pg rent, office rent, security deposit, brokerage, nobroker, society maintenance,
    maintenance, property tax, house tax, furniture, sofa, mattress, bed, bedsheet, pillow, curtain, table, chair, cupboard, wardrobe, home decor,
    appliance, fridge, refrigerator, washing machine, microwave, mixer grinder, air conditioner, ac service, ac repair,
    geyser, cooler, fan, water purifier, ro service, kitchenware, utensils, bulb, hardware, paint, painting, painter,
    plumber, plumbing, electrician, carpenter, repair, renovation, cleaning, house cleaning, pest control, maid, cook salary,
    servant, housekeeping, watchman, gardener, plants, packers and movers, ikea, pepperfry, urban ladder, home centre,
    home depot, lowes, wayfair`,
  Kids: `
    kids, baby, baby food, baby clothes, baby products, diaper, nappy, pampers, huggies, baby wipes, stroller, pram,
    cerelac, infant formula, toy, lego, hot wheels, firstcry, hopscotch, hamleys, daycare, day care, creche, babysitter,
    nanny, playschool, play school, preschool, pocket money, children`,
  Pets: `
    pet, pet food, pet shop, dog, dog food, puppy, cat, cat food, cat litter, kitten, aquarium, fish food, bird food, vet,
    veterinary, veterinarian, pet grooming, dog grooming, pedigree, whiskas, royal canin, drools, supertails, heads up for tails, petco, chewy`,
  "Gifts & Donations": `
    gift, gift card, birthday gift, wedding gift, anniversary gift, birthday present, return gift, rakhi, shagun,
    bouquet, flowers, greeting card, ferns n petals, igp, donation, donate, charity, ngo, temple, mandir, church, mosque, gurudwara,
    pooja, puja, puja items, prasad, zakat, tithe, milaap, ketto, giveindia, crowdfunding`,
  "Loans & EMI": `
    emi, loan, loan emi, home loan, car loan, bike loan, personal loan, education loan, gold loan, mortgage, credit card,
    credit card bill, credit card payment, cred, bajaj finserv, bajaj finance, installment, instalment, interest payment, udhaar, udhar,
    debt, simpl, lazypay, klarna, afterpay`,
  Savings: `
    saving, savings, investment, invest, sip, mutual fund, stocks, shares, fixed deposit, recurring deposit, fd, rd,
    ppf, nps, epf, provident fund, emergency fund, gold coin, digital gold, gold etf, bonds, crypto, bitcoin, zerodha, groww,
    upstox, angel one, kuvera, coin dcx, coindcx, wazirx, robinhood, vanguard, chit fund`,
  Work: `
    work, office, office supplies, coworking, co working, wework, software, software license, license, equipment, business,
    business cards, visiting card, slack, zoom, linkedin, freelance, freelancer, client meeting, client lunch, client dinner,
    team lunch, conference, courier, postage, speed post, printer, printer ink, aws, google workspace, github, figma, jira,
    upwork, fiverr`,
};

// Where a match goes when the account does not have its category.
const FALLBACKS = {
  Groceries: "Food",
  Travel: "Transport",
  Subscriptions: "Entertainment",
  "Personal Care": "Health",
  "Gifts & Donations": "Shopping",
  "Loans & EMI": "Bills",
};

/** Lowercase words split by single spaces: "McDonald's" -> "mcdonalds", "UPI/OLA123" -> "upi ola 123". */
const normalize = (text) =>
  text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/\+/g, " plus ")
    .replace(/([a-z])(?=\d)|(\d)(?=[a-z])/g, "$1$2 ")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();

/** [keyword, category] pairs, longest keyword first. */
export const KEYWORD_ENTRIES = Object.entries(KEYWORDS)
  .flatMap(([category, list]) => list.split(",").map((word) => [normalize(word), category]))
  .sort(([a], [b]) => b.length - a.length);

/**
 * Suggests a category for an expense name, or null when nothing matches.
 * Pass the account's categories to only get one of those back.
 */
export const autoCategorize = (name, categories) => {
  if (!name) return null;

  const text = ` ${normalize(name)} `;
  const isAvailable = (category) => !categories || categories.includes(category);

  for (const [keyword, category] of KEYWORD_ENTRIES) {
    if (![keyword, `${keyword}s`, `${keyword}es`].some((word) => text.includes(` ${word} `))) continue;
    if (isAvailable(category)) return category;
    if (FALLBACKS[category] && isAvailable(FALLBACKS[category])) return FALLBACKS[category];
  }
  return null;
};
