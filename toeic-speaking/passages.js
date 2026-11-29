// Original practice passages in the style of TOEIC Speaking Q1–2 (Read a Text Aloud).
// Each has the features the test likes: lists of three, proper nouns, numbers, a question or two.
window.PASSAGES = [
  {
    id: "p01", type: "안내 방송", title: "Airport delay",
    text: "Attention, passengers on the Skyline Air evening flight to Vancouver. Due to heavy fog, your departure has been delayed by approximately forty minutes. While you wait, you are welcome to visit our cafés, bookstores, and duty-free shops. We will announce the new boarding time as soon as it becomes available. Thank you for your patience and understanding."
  },
  {
    id: "p02", type: "광고", title: "Fresh Market opening",
    text: "Are you looking for fresh, affordable groceries close to home? Fresh Market is opening its newest location on Riverside Avenue this Saturday. Shoppers will find locally grown fruit, freshly baked bread, and a wide selection of organic products. To celebrate, the first one hundred customers will receive a free reusable shopping bag. Come early and see what's new!"
  },
  {
    id: "p03", type: "자동 응답", title: "Dental clinic voicemail",
    text: "Thank you for calling Bright Smile Dental Clinic. Our office is currently closed. Our regular hours are Monday through Friday, from nine in the morning to six in the evening If you would like to schedule, change, or cancel an appointment, please leave your name, phone number, and a brief message. A member of our staff will return your call on the next business day."
  },
  {
    id: "p04", type: "라디오 뉴스", title: "Traffic report",
    text: "Good morning, and welcome to the seven o'clock traffic report. Drivers heading downtown should expect delays on Highway Nine because of road construction near the Riverside exit. If possible, consider taking Maple Street, Park Road, or the Central Expressway instead. Public transportation is running on schedule, so this might be a great day to leave your car at home."
  },
  {
    id: "p05", type: "인물 소개", title: "Introducing a speaker",
    text: "Welcome to this year's Business Leaders Conference. Our first speaker today is Dr. Rachel Morgan, the founder of Greenway Solutions. Over the past fifteen years, Dr. Morgan has helped hundreds of companies reduce their energy costs, improve their workplaces, and develop more sustainable products. Please join me in giving a warm welcome to Dr. Rachel Morgan."
  },
  {
    id: "p06", type: "투어 안내", title: "Museum tour",
    text: "Hello, everyone, and thank you for joining today's tour of the Harbor City History Museum. Over the next hour, we'll explore exhibits on the city's early settlers, its busy shipping industry, and its famous lighthouse. Photography is allowed in most galleries, but please do not use a flash. If you have any questions, feel free to ask me at any time."
  },
  {
    id: "p07", type: "사내 공지", title: "Office renovation",
    text: "Good afternoon, staff. As many of you know, the third floor of our building will be renovated next month. During this time, the marketing, design, and accounting teams will move temporarily to the conference rooms on the fifth floor. Please pack your personal belongings by Thursday evening. If you have any concerns, contact the facilities manager, Mr. Lee."
  },
  {
    id: "p08", type: "일기 예보", title: "Weekend weather",
    text: "Here is your weekend weather forecast for the Lakeview area. Saturday will be sunny and warm, with temperatures reaching twenty-eight degrees in the afternoon. However, clouds will move in on Sunday morning, bringing strong winds, heavy rain, and possibly thunderstorms. If you are planning a picnic, a hike, or a bike ride, Saturday is definitely the better choice."
  },
  {
    id: "p09", type: "광고", title: "Language school",
    text: "Do you want to improve your English for work, travel, or study? At Clearpath Language Academy, our experienced teachers offer small classes, flexible schedules, and personalized feedback. Whether you are a beginner or an advanced learner, we have a program that fits your needs. Visit our website today and sign up for a free trial lesson."
  },
  {
    id: "p10", type: "안내 방송", title: "Department store",
    text: "Good evening, shoppers, and thank you for visiting Westfield Department Store. Please note that the store will be closing in fifteen minutes. We kindly ask that you bring your final purchases to the nearest register. Don't forget that our winter sale continues tomorrow, with special discounts on coats, boots, and accessories. We hope to see you again soon."
  },
  {
    id: "p11", type: "회의 시작", title: "Monthly meeting",
    text: "Thank you all for coming to this month's sales meeting. Before we begin, I'd like to congratulate the team in our Seoul office for exceeding their quarterly target by twelve percent. Today, we'll review last month's results, discuss our new pricing strategy, and plan our booth for the upcoming trade fair. Let's get started with the first item on the agenda."
  },
  {
    id: "p12", type: "자동 응답", title: "Library information",
    text: "You have reached the Oakwood Public Library information line. To renew a book, press one. To ask about events, workshops, or children's programs, press two. For all other questions, please stay on the line. Remember that our new study rooms are now available, and they can be reserved online up to seven days in advance."
  },
  {
    id: "p13", type: "안내 방송", title: "Train platform change",
    text: "Attention, all passengers traveling to Brookfield. The eleven fifteen express train will now depart from platform six instead of platform two. Passengers with heavy luggage, strollers, or bicycles are encouraged to use the elevators at the north end of the station. We apologize for any inconvenience and thank you for traveling with Metro Rail."
  },
  {
    id: "p14", type: "광고", title: "Fitness center",
    text: "Are you ready to get in shape this spring? Peak Performance Fitness offers modern equipment, friendly trainers, and more than forty group classes every week. Whether you enjoy yoga, cycling, or strength training, you'll find something you love. Sign up before the end of the month and get your first three months at half price. Visit us today!"
  },
  {
    id: "p15", type: "자동 응답", title: "Hotel reservations",
    text: "Thank you for calling the Seaside Grand Hotel. If you would like to make a new reservation, press one. To change or cancel an existing booking, press two. For information about our restaurant, spa, or fitness center, press three. If you need assistance from the front desk, please stay on the line, and your call will be answered shortly."
  },
  {
    id: "p16", type: "라디오 뉴스", title: "City park opening",
    text: "In local news, the newly renovated Riverside Park will officially reopen this Saturday morning. Over the past year, the city has added walking trails, a children's playground, and an outdoor stage for summer concerts. Mayor Thompson will attend the opening ceremony, which begins at ten o'clock. Residents are encouraged to arrive early, as parking is limited."
  },
  {
    id: "p17", type: "인물 소개", title: "Award ceremony",
    text: "Good evening, everyone, and welcome to the annual Employee Recognition Dinner. Tonight, we are pleased to honor Linda Park, who has worked in our customer service department for over twenty years. Throughout her career, Linda has trained new staff, improved our response times, and earned the trust of countless customers. Let's give her a big round of applause."
  },
  {
    id: "p18", type: "투어 안내", title: "Factory tour",
    text: "Welcome to the Sunny Valley Juice factory. On today's tour, you'll see how fresh oranges, apples, and grapes are washed, pressed, and bottled. For your safety, please wear the protective glasses we have provided and stay behind the yellow lines at all times. At the end of the tour, you can sample our newest flavors in the visitor center."
  },
  {
    id: "p19", type: "사내 공지", title: "Computer system update",
    text: "Attention, all employees. Our computer system will be updated this Friday evening between seven and eleven o'clock. During this time, you will not be able to access email, shared files, or the company website. Please save your work and log out before you leave the office. If you experience any problems on Monday morning, contact the technical support team."
  },
  {
    id: "p20", type: "일기 예보", title: "Snowstorm warning",
    text: "This is your evening weather update. A strong winter storm is expected to arrive in the region early tomorrow morning. We could see heavy snow, icy roads, and strong winds throughout the day. Drivers should allow extra time for their commute, and schools may announce delays or closures. Stay safe, dress warmly, and stay tuned for more updates."
  },
  {
    id: "p21", type: "광고", title: "Furniture sale",
    text: "Looking for a new sofa, dining table, or bookshelf? Then don't miss the end-of-season sale at Homestyle Furniture. This weekend only, you can save up to forty percent on selected items. We also offer free delivery for purchases over five hundred dollars. Our friendly staff will help you find the perfect pieces for your home. Stop by and see for yourself!"
  },
  {
    id: "p22", type: "안내 방송", title: "Museum closing",
    text: "Good afternoon, visitors. The Lakeside Art Museum will be closing in thirty minutes. Please make your way toward the main exit on the first floor. If you would like to purchase books, postcards, or prints, our gift shop will remain open until six o'clock. We hope you enjoyed today's special exhibition, and we look forward to welcoming you again soon."
  },
  {
    id: "p23", type: "회의 시작", title: "Project kickoff",
    text: "Good morning, team, and thank you for joining today's kickoff meeting. As you know, we'll be launching our new mobile application in early autumn. This morning, we'll introduce the project schedule, review each team's responsibilities, and discuss our marketing plan. Please feel free to share your ideas and concerns. Our success depends on clear communication from the very beginning."
  },
  {
    id: "p24", type: "자동 응답", title: "Bank customer service",
    text: "You have reached Northstar Bank customer service. If you have lost your card or think your account has been used without permission, press one immediately. For questions about loans, savings accounts, or online banking, press two. To speak with a representative, press zero. Please note that our phone lines are busiest on Monday mornings."
  },
  {
    id: "p25", type: "라디오 뉴스", title: "Business news",
    text: "And now for today's business news. Greenleaf Foods, one of the country's largest grocery chains, announced plans to open twelve new stores next year. The company says the new locations will focus on fresh produce, ready-made meals, and environmentally friendly packaging. The expansion is expected to create more than two thousand jobs across the region."
  },
  {
    id: "p26", type: "투어 안내", title: "City bus tour",
    text: "Hello, and welcome aboard the Harbor City sightseeing bus. My name is Daniel, and I'll be your guide today. During our two-hour tour, we'll pass the historic city hall, the famous fish market, and the beautiful Bayview Bridge. We'll make a short stop at Central Square, where you can take photos and buy snacks. Please remain seated while the bus is moving."
  },
  {
    id: "p27", type: "사내 공지", title: "Parking lot repairs",
    text: "Good morning, everyone. Please be aware that the east parking lot will be closed next Tuesday and Wednesday for repairs. During those two days, employees may park in the west lot or at the public garage on Oak Street. A free shuttle will run every fifteen minutes between the garage and our main entrance. Thank you for your cooperation."
  },
  {
    id: "p28", type: "광고", title: "Cooking classes",
    text: "Have you always wanted to cook like a professional chef? At the Kitchen Studio, our experienced instructors teach small classes in Italian, Korean, and French cooking. Each lesson is hands-on, so you'll prepare and enjoy your own meal. Classes are held on weekday evenings and weekend afternoons. Book online now and receive a free apron with your first class."
  },
  {
    id: "p29", type: "안내 방송", title: "Flight boarding",
    text: "Good evening, ladies and gentlemen. We are now ready to begin boarding the Pacific Airways flight to Singapore. Passengers traveling with small children, as well as those who need extra assistance, are welcome to board first. Please have your boarding pass and passport ready for inspection. We kindly remind you that each passenger may bring only one carry-on bag."
  },
  {
    id: "p30", type: "인물 소개", title: "Guest on a radio show",
    text: "Welcome back to Morning Talk. My guest today is James Carter, the author of the best-selling book Small Steps, Big Changes. In his book, James explains how simple daily habits, such as walking, reading, and getting enough sleep, can improve both our health and our careers. James, thank you for joining us, and congratulations on your success."
  }
];
