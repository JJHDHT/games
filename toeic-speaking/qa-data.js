// Original practice questions in the style of TOEIC Speaking Q5–7 and Q11.
// Each question has a model answer and a few useful expressions.
window.QA_SETS = [
  {
    id: "s01", type: "Q5-7", title: "Coffee shops",
    context: "Imagine that a marketing firm is doing research in your country. You have agreed to participate in a telephone interview about coffee shops.",
    questions: [
      { q: "How often do you go to a coffee shop, and who do you usually go with?", prep: 3, time: 15,
        model: "I go to a coffee shop about three times a week, usually with my coworkers during our lunch break. Sometimes I go alone on weekends to read a book.",
        expressions: ["about three times a week", "during our lunch break", "on weekends"] },
      { q: "What is the most important thing for you when choosing a coffee shop?", prep: 3, time: 15,
        model: "For me, the most important thing is the atmosphere. I like quiet places with comfortable seats, because I often go there to relax or to study.",
        expressions: ["For me, the most important thing is ~", "comfortable seats", "because I often ~"] },
      { q: "Would you be interested in a coffee shop that also sells books and stationery? Why or why not?", prep: 3, time: 30,
        model: "Yes, I would be very interested. First, I love reading, so it would be convenient to buy a book and enjoy it with a cup of coffee in the same place. Also, I often need notebooks and pens for work, so I could save time by shopping there. I think it would be a great place to spend a weekend afternoon.",
        expressions: ["Yes, I would be very interested.", "it would be convenient to ~", "I could save time by ~ing"] },
    ],
  },
  {
    id: "s02", type: "Q5-7", title: "Public libraries",
    context: "Imagine that your local city council is doing research about public libraries. You have agreed to participate in a telephone interview.",
    questions: [
      { q: "When was the last time you visited a library, and what did you do there?", prep: 3, time: 15,
        model: "The last time I visited a library was about two weeks ago. I borrowed a few novels and studied for an English exam for a couple of hours.",
        expressions: ["The last time I ~ was ~ ago", "borrowed a few novels", "for a couple of hours"] },
      { q: "How do you usually get to the library, and how long does it take?", prep: 3, time: 15,
        model: "I usually walk to the library because it's close to my apartment. It only takes about ten minutes, so it's very convenient.",
        expressions: ["I usually walk to ~", "It only takes about ~ minutes", "it's very convenient"] },
      { q: "If the library offered free classes, what kind of class would you like to take? Why?", prep: 3, time: 30,
        model: "I would like to take a computer skills class, such as how to use spreadsheets. These days, most jobs require basic computer skills, and I think it would help me work more efficiently. Also, private classes are expensive, so a free class at the library would be a great opportunity for people like me.",
        expressions: ["I would like to take ~", "such as ~", "would be a great opportunity"] },
    ],
  },
  {
    id: "s03", type: "Q5-7", title: "Online shopping",
    context: "Imagine that a consumer research company is conducting a survey about online shopping. You have agreed to participate in a telephone interview.",
    questions: [
      { q: "What was the last thing you bought online, and why did you buy it online?", prep: 3, time: 15,
        model: "The last thing I bought online was a pair of running shoes. I bought them online because they were much cheaper than in the store.",
        expressions: ["The last thing I bought online was ~", "a pair of ~", "much cheaper than ~"] },
      { q: "Do you usually read reviews before buying something online? Why or why not?", prep: 3, time: 15,
        model: "Yes, I always read reviews before I buy something. Reviews from other customers help me check the quality and the real size of the product.",
        expressions: ["Yes, I always ~", "help me check ~", "the quality of the product"] },
      { q: "What are some disadvantages of shopping online?", prep: 3, time: 30,
        model: "I think there are a couple of disadvantages. First, you can't see or touch the product before you buy it, so sometimes it looks different from the picture. Second, returning items can be inconvenient, because you have to pack them and wait for a refund. For these reasons, I still prefer to buy clothes in stores.",
        expressions: ["there are a couple of disadvantages", "it looks different from the picture", "wait for a refund"] },
    ],
  },
  {
    id: "s04", type: "Q5-7", title: "Exercise",
    context: "Imagine that a health magazine is doing research about exercise habits. You have agreed to participate in a telephone interview.",
    questions: [
      { q: "How often do you exercise, and where do you usually do it?", prep: 3, time: 15,
        model: "I exercise about four times a week. I usually go to a gym near my office right after work, and on weekends I go jogging in the park.",
        expressions: ["right after work", "go jogging", "near my office"] },
      { q: "Do you prefer to exercise alone or with other people?", prep: 3, time: 15,
        model: "I prefer to exercise with other people, because it's more fun and it keeps me motivated. When I exercise alone, I give up easily.",
        expressions: ["I prefer to ~", "it keeps me motivated", "I give up easily"] },
      { q: "What advice would you give to someone who wants to start exercising?", prep: 3, time: 30,
        model: "I would tell them to start slowly and choose an activity they enjoy. For example, if you like music, a dance class could be a good choice. It's also important to set a regular schedule, like exercising every Monday and Thursday. If you start too hard, you might get tired or hurt, and then you'll quit.",
        expressions: ["I would tell them to ~", "It's also important to ~", "set a regular schedule"] },
    ],
  },
  {
    id: "s05", type: "Q5-7", title: "Smartphone apps",
    context: "Imagine that a technology company is doing research about smartphone use. You have agreed to participate in a telephone interview.",
    questions: [
      { q: "Which app do you use the most, and how long do you use it each day?", prep: 3, time: 15,
        model: "I use a messaging app the most. I probably use it for about two hours a day to chat with my friends and coworkers.",
        expressions: ["I use ~ the most", "probably", "for about two hours a day"] },
      { q: "Have you ever paid for an app? Why or why not?", prep: 3, time: 15,
        model: "Yes, I have. I paid for a language learning app last year, because the free version had too many ads and limited lessons.",
        expressions: ["Yes, I have.", "the free version", "too many ads"] },
      { q: "Do you think people spend too much time on their smartphones? Why or why not?", prep: 3, time: 30,
        model: "Yes, I think so. These days, many people look at their phones even when they are eating with family or friends. That can make conversations shorter and less meaningful. Also, using a phone late at night can make it hard to sleep well. So I think people should try to limit their screen time a little.",
        expressions: ["Yes, I think so.", "These days, ~", "limit their screen time"] },
    ],
  },
  {
    id: "s06", type: "Q5-7", title: "Weekend trips",
    context: "Imagine that a travel agency is doing research about short trips. You have agreed to participate in a telephone interview.",
    questions: [
      { q: "When was the last time you took a short trip, and where did you go?", prep: 3, time: 15,
        model: "The last time I took a short trip was last month. I went to Gangneung with my family and enjoyed the beach and some fresh seafood.",
        expressions: ["The last time I took a trip was ~", "with my family", "enjoyed ~"] },
      { q: "Do you usually plan your trips in advance or decide at the last minute?", prep: 3, time: 15,
        model: "I usually plan my trips in advance, because popular hotels get fully booked quickly, especially on weekends.",
        expressions: ["in advance", "at the last minute", "get fully booked"] },
      { q: "What is the best way to find information about a travel destination? Why?", prep: 3, time: 30,
        model: "I think the best way is to read travel blogs. Bloggers share real experiences, so you can find useful tips about local restaurants, transportation, and prices. Also, they usually post lots of photos, which help you decide where to go. Of course, it's a good idea to check the official tourism website too, for accurate opening hours.",
        expressions: ["I think the best way is to ~", "real experiences", "it's a good idea to ~"] },
    ],
  },
  {
    "id": "s07",
    "type": "Q5-7",
    "title": "Eating out",
    "context": "Imagine that a restaurant magazine is doing research in your area. You have agreed to participate in a telephone interview about eating out.",
    "questions": [
      {
        "q": "How often do you eat at restaurants, and who do you usually go with?",
        "prep": 3,
        "time": 15,
        "model": "I eat at restaurants about twice a week. I usually go with my family on weekends, and sometimes with my coworkers after work.",
        "expressions": [
          "about twice a week",
          "on weekends",
          "after work"
        ]
      },
      {
        "q": "What kind of food do you usually order when you eat out?",
        "prep": 3,
        "time": 15,
        "model": "I usually order Korean food, like grilled meat or noodle soup, because it's filling and reminds me of home cooking.",
        "expressions": [
          "I usually order ~",
          "like ~",
          "it's filling"
        ]
      },
      {
        "q": "What would make you choose a new restaurant instead of one you already know?",
        "prep": 3,
        "time": 30,
        "model": "I would choose a new restaurant if it had very good online reviews. If many people say the food is delicious and the service is friendly, I want to try it. Also, if a restaurant offers a special discount for its opening, that would make me curious. Trying new places is a fun way to spend time with friends.",
        "expressions": [
          "I would choose ~ if ~",
          "online reviews",
          "that would make me curious"
        ]
      }
    ]
  },
  {
    "id": "s08",
    "type": "Q5-7",
    "title": "Movies",
    "context": "Imagine that an entertainment company is doing research in your area. You have agreed to participate in a telephone interview about watching movies.",
    "questions": [
      {
        "q": "When was the last time you watched a movie, and where did you watch it?",
        "prep": 3,
        "time": 15,
        "model": "The last time I watched a movie was last Saturday. I watched it at home on a streaming service with my sister.",
        "expressions": [
          "The last time I ~ was ~",
          "on a streaming service",
          "with my sister"
        ]
      },
      {
        "q": "What kind of movies do you enjoy the most?",
        "prep": 3,
        "time": 15,
        "model": "I enjoy comedies the most, because they help me relax and forget about stress after a long week.",
        "expressions": [
          "I enjoy ~ the most",
          "help me relax",
          "after a long week"
        ]
      },
      {
        "q": "Do you prefer watching movies at a theater or at home? Why?",
        "prep": 3,
        "time": 30,
        "model": "I prefer watching movies at home. First, it's much cheaper, because I can watch many movies with one monthly subscription. Second, it's more comfortable, since I can pause the movie, eat my own snacks, and wear comfortable clothes. Theaters have bigger screens, but for me, convenience is more important.",
        "expressions": [
          "I prefer ~ing",
          "with one monthly subscription",
          "for me, ~ is more important"
        ]
      }
    ]
  },
  {
    "id": "s09",
    "type": "Q5-7",
    "title": "Music",
    "context": "Imagine that a music streaming company is doing research in your area. You have agreed to participate in a telephone interview about listening to music.",
    "questions": [
      {
        "q": "How often do you listen to music, and when do you usually listen to it?",
        "prep": 3,
        "time": 15,
        "model": "I listen to music every day. I usually listen to it on my way to work and when I exercise in the evening.",
        "expressions": [
          "every day",
          "on my way to work",
          "when I exercise"
        ]
      },
      {
        "q": "What type of music do you like, and why?",
        "prep": 3,
        "time": 15,
        "model": "I like pop music because the songs are cheerful and easy to sing along to. It always puts me in a good mood.",
        "expressions": [
          "easy to sing along to",
          "It always puts me in a good mood."
        ]
      },
      {
        "q": "Would you pay to go to a live concert? Why or why not?",
        "prep": 3,
        "time": 30,
        "model": "Yes, I would. Seeing a singer perform live is a completely different experience from listening to a recording. The sound is powerful, and I can feel the energy of the crowd. For example, I went to a concert last year, and I still remember how exciting it was. Tickets are expensive, but I think it's worth it once or twice a year.",
        "expressions": [
          "Yes, I would.",
          "a completely different experience",
          "I think it's worth it"
        ]
      }
    ]
  },
  {
    "id": "s10",
    "type": "Q5-7",
    "title": "Public transportation",
    "context": "Imagine that your city's transportation department is doing research in your area. You have agreed to participate in a telephone interview about public transportation.",
    "questions": [
      {
        "q": "How do you usually get to work or school, and how long does it take?",
        "prep": 3,
        "time": 15,
        "model": "I usually take the subway to work. It takes about forty minutes, including a short walk from the station.",
        "expressions": [
          "I usually take the subway",
          "It takes about ~",
          "including ~"
        ]
      },
      {
        "q": "What do you usually do while you are on the bus or subway?",
        "prep": 3,
        "time": 15,
        "model": "I usually listen to podcasts or read news articles on my phone. Sometimes I just close my eyes and rest.",
        "expressions": [
          "I usually ~ or ~",
          "on my phone",
          "close my eyes and rest"
        ]
      },
      {
        "q": "What could the city do to improve public transportation in your area?",
        "prep": 3,
        "time": 30,
        "model": "I think the city should run more buses during rush hour. In the morning, buses are so crowded that people often have to wait for the next one. Also, it would be helpful to have screens at every bus stop showing exactly when the next bus will arrive. These changes would save time and make commuting less stressful.",
        "expressions": [
          "I think the city should ~",
          "during rush hour",
          "it would be helpful to ~"
        ]
      }
    ]
  },
  {
    "id": "s11",
    "type": "Q5-7",
    "title": "Reading",
    "context": "Imagine that a publishing company is doing research in your area. You have agreed to participate in a telephone interview about reading habits.",
    "questions": [
      {
        "q": "How many books do you read in a year, and what kind of books do you read?",
        "prep": 3,
        "time": 15,
        "model": "I read about ten books a year. I mostly read novels and self-improvement books.",
        "expressions": [
          "about ten books a year",
          "I mostly read ~"
        ]
      },
      {
        "q": "Do you prefer paper books or e-books? Why?",
        "prep": 3,
        "time": 15,
        "model": "I prefer paper books, because I like the feeling of turning pages, and reading on a screen makes my eyes tired.",
        "expressions": [
          "I prefer ~",
          "the feeling of turning pages",
          "makes my eyes tired"
        ]
      },
      {
        "q": "What would encourage people in your country to read more books?",
        "prep": 3,
        "time": 30,
        "model": "I think more book clubs at libraries and community centers would help. When people read the same book and talk about it together, reading becomes more fun and social. Also, bookstores could offer discounts for students and young workers. If books were cheaper and easier to share, more people would start reading.",
        "expressions": [
          "I think ~ would help",
          "reading becomes more fun",
          "If ~, more people would ~"
        ]
      }
    ]
  },
  {
    "id": "s12",
    "type": "Q5-7",
    "title": "Hobbies",
    "context": "Imagine that a lifestyle magazine is doing research in your area. You have agreed to participate in a telephone interview about hobbies.",
    "questions": [
      {
        "q": "What do you usually do in your free time?",
        "prep": 3,
        "time": 15,
        "model": "In my free time, I usually go hiking or take photos. I especially enjoy going to the mountains on Sunday mornings.",
        "expressions": [
          "In my free time, ~",
          "I especially enjoy ~"
        ]
      },
      {
        "q": "When did you start your favorite hobby, and why?",
        "prep": 3,
        "time": 15,
        "model": "I started taking photos about three years ago, because I wanted to keep good memories from my trips.",
        "expressions": [
          "I started ~ing about ~ ago",
          "keep good memories"
        ]
      },
      {
        "q": "Do you think it's better to have a hobby you do alone or with others? Why?",
        "prep": 3,
        "time": 30,
        "model": "I think it's better to have a hobby you do with others. First, you can make new friends who share the same interests. For example, I joined a hiking club last year, and now I have a group of friends I meet every month. Second, doing a hobby with others keeps you motivated, because you don't want to miss the meetings.",
        "expressions": [
          "share the same interests",
          "I joined ~ last year",
          "keeps you motivated"
        ]
      }
    ]
  },
  {
    "id": "s13",
    "type": "Q5-7",
    "title": "Hotels",
    "context": "Imagine that a travel company is doing research in your area. You have agreed to participate in a telephone interview about staying in hotels.",
    "questions": [
      {
        "q": "When was the last time you stayed in a hotel, and why were you there?",
        "prep": 3,
        "time": 15,
        "model": "The last time I stayed in a hotel was two months ago. I was in Busan for a business conference.",
        "expressions": [
          "The last time I stayed ~",
          "for a business conference"
        ]
      },
      {
        "q": "What is the most important thing to you when choosing a hotel?",
        "prep": 3,
        "time": 15,
        "model": "For me, the most important thing is location. I like hotels near a subway station so I can travel around easily.",
        "expressions": [
          "For me, the most important thing is ~",
          "so I can ~"
        ]
      },
      {
        "q": "Would you prefer to stay in a large hotel or a small guesthouse? Why?",
        "prep": 3,
        "time": 30,
        "model": "I would prefer a large hotel. Large hotels usually have more facilities, such as a gym, a restaurant, and a business center, which are useful when I travel for work. Also, they often have staff at the front desk all day and night, so I can get help anytime. Guesthouses can be charming, but I feel more comfortable in a hotel.",
        "expressions": [
          "I would prefer ~",
          "such as ~",
          "I feel more comfortable ~"
        ]
      }
    ]
  },
  {
    "id": "s14",
    "type": "Q5-7",
    "title": "Cooking at home",
    "context": "Imagine that a food company is doing research in your area. You have agreed to participate in a telephone interview about cooking at home.",
    "questions": [
      {
        "q": "How often do you cook at home, and what do you usually make?",
        "prep": 3,
        "time": 15,
        "model": "I cook at home about four times a week. I usually make simple dishes like fried rice or pasta.",
        "expressions": [
          "about four times a week",
          "simple dishes like ~"
        ]
      },
      {
        "q": "Where did you learn how to cook?",
        "prep": 3,
        "time": 15,
        "model": "I mostly learned how to cook from my mother, and recently I've also been watching cooking videos online.",
        "expressions": [
          "I mostly learned ~ from ~",
          "recently I've also been ~ing"
        ]
      },
      {
        "q": "Do you think cooking classes are a good idea for busy workers? Why or why not?",
        "prep": 3,
        "time": 30,
        "model": "Yes, I think they are a good idea. Busy workers often eat fast food because they don't know how to cook quickly. A cooking class can teach them easy and healthy recipes that take only twenty minutes. Also, cooking at home saves a lot of money compared to eating out every day. So I believe a short class would be very useful.",
        "expressions": [
          "Yes, I think they are a good idea.",
          "compared to ~",
          "I believe ~ would be very useful"
        ]
      }
    ]
  },
  {
    "id": "s15",
    "type": "Q5-7",
    "title": "Pets",
    "context": "Imagine that a pet supply company is doing research in your area. You have agreed to participate in a telephone interview about pets.",
    "questions": [
      {
        "q": "Do you have a pet now, or have you had one in the past?",
        "prep": 3,
        "time": 15,
        "model": "Yes, I have a small dog named Coco. I've had her for about five years, and she is part of our family.",
        "expressions": [
          "I've had her for ~",
          "part of our family"
        ]
      },
      {
        "q": "Where do people in your area usually buy pet food and supplies?",
        "prep": 3,
        "time": 15,
        "model": "Most people buy pet food online because it's cheaper, but some go to large pet stores near the shopping mall.",
        "expressions": [
          "Most people ~",
          "because it's cheaper",
          "some go to ~"
        ]
      },
      {
        "q": "What are the advantages of having a pet?",
        "prep": 3,
        "time": 30,
        "model": "There are several advantages. First, pets can reduce stress. When I come home tired, my dog runs to greet me, and I feel happy right away. Second, having a dog makes you exercise more, because you need to walk it every day. Finally, pets can teach children responsibility, since they have to feed and take care of them.",
        "expressions": [
          "There are several advantages.",
          "reduce stress",
          "teach children responsibility"
        ]
      }
    ]
  },
  {
    "id": "s16",
    "type": "Q5-7",
    "title": "Seasons and weather",
    "context": "Imagine that a weather service company is doing research in your area. You have agreed to participate in a telephone interview about seasons and weather.",
    "questions": [
      {
        "q": "What is your favorite season, and why?",
        "prep": 3,
        "time": 15,
        "model": "My favorite season is autumn, because the weather is cool and the mountains are full of beautiful colors.",
        "expressions": [
          "My favorite season is ~",
          "full of beautiful colors"
        ]
      },
      {
        "q": "How do you usually check the weather?",
        "prep": 3,
        "time": 15,
        "model": "I usually check the weather on a smartphone app every morning before I leave home.",
        "expressions": [
          "I usually check ~ on a smartphone app",
          "before I leave home"
        ]
      },
      {
        "q": "How does the weather affect your daily activities?",
        "prep": 3,
        "time": 30,
        "model": "The weather affects my activities a lot. When it's sunny, I like to walk to work and have lunch outside. But when it rains, I take the bus and stay inside most of the day. In summer, it's very hot and humid, so I usually exercise indoors at the gym. So I always plan my day after checking the forecast.",
        "expressions": [
          "affects ~ a lot",
          "When it's sunny, ~",
          "after checking the forecast"
        ]
      }
    ]
  },
  {
    "id": "s17",
    "type": "Q5-7",
    "title": "Online courses",
    "context": "Imagine that an education company is doing research in your area. You have agreed to participate in a telephone interview about online courses.",
    "questions": [
      {
        "q": "Have you ever taken an online course? What was it about?",
        "prep": 3,
        "time": 15,
        "model": "Yes, I have. Last year, I took an online course about basic computer programming.",
        "expressions": [
          "Yes, I have.",
          "I took an online course about ~"
        ]
      },
      {
        "q": "How much time do you spend studying each week?",
        "prep": 3,
        "time": 15,
        "model": "I spend about five hours a week studying, mostly on weekday evenings after dinner.",
        "expressions": [
          "I spend about ~ hours a week ~ing",
          "mostly on weekday evenings"
        ]
      },
      {
        "q": "What are the advantages and disadvantages of online courses compared to classroom courses?",
        "prep": 3,
        "time": 30,
        "model": "The biggest advantage of online courses is flexibility. You can study anytime and anywhere, and you can watch the lessons again if you don't understand something. However, the disadvantage is that it's easy to lose motivation without a teacher or classmates around you. So online courses are great for people who can manage their own time well.",
        "expressions": [
          "The biggest advantage of ~ is ~",
          "However, the disadvantage is that ~",
          "manage their own time"
        ]
      }
    ]
  },
  {
    "id": "s18",
    "type": "Q5-7",
    "title": "News",
    "context": "Imagine that a media company is doing research in your area. You have agreed to participate in a telephone interview about how people get the news.",
    "questions": [
      {
        "q": "How often do you check the news, and how do you usually get it?",
        "prep": 3,
        "time": 15,
        "model": "I check the news every morning. I usually read headlines on a news app while I'm on the subway.",
        "expressions": [
          "every morning",
          "read headlines on a news app"
        ]
      },
      {
        "q": "What kind of news are you most interested in?",
        "prep": 3,
        "time": 15,
        "model": "I'm most interested in economic news, because it helps me understand prices, jobs, and my own finances.",
        "expressions": [
          "I'm most interested in ~",
          "it helps me understand ~"
        ]
      },
      {
        "q": "Do you think newspapers will disappear in the future? Why or why not?",
        "prep": 3,
        "time": 30,
        "model": "Yes, I think printed newspapers will mostly disappear. These days, most people read news on their phones, because it's free, fast, and updated all the time. Also, printing newspapers uses a lot of paper, which is not good for the environment. However, newspaper companies will survive by moving online and offering digital subscriptions.",
        "expressions": [
          "These days, most people ~",
          "updated all the time",
          "However, ~ will survive by ~"
        ]
      }
    ]
  },
  {
    "id": "s19",
    "type": "Q5-7",
    "title": "Local festivals",
    "context": "Imagine that a tourism office is doing research in your area. You have agreed to participate in a telephone interview about local festivals.",
    "questions": [
      {
        "q": "When was the last time you went to a festival, and what was it like?",
        "prep": 3,
        "time": 15,
        "model": "The last time I went to a festival was last spring. It was a cherry blossom festival, and it was very crowded but beautiful.",
        "expressions": [
          "The last time I went to ~ was ~",
          "very crowded but beautiful"
        ]
      },
      {
        "q": "Who do you usually go to festivals with?",
        "prep": 3,
        "time": 15,
        "model": "I usually go with my friends from college, because we enjoy taking pictures and trying street food together.",
        "expressions": [
          "I usually go with ~",
          "trying street food"
        ]
      },
      {
        "q": "What would make a local festival more enjoyable for visitors?",
        "prep": 3,
        "time": 30,
        "model": "I think more seating areas and clean restrooms would make a big difference. At many festivals, visitors have to stand for hours and wait in long lines. It would also be nice to have more events for families, such as performances and hands-on activities for children. If visitors feel comfortable, they will stay longer and come back next year.",
        "expressions": [
          "would make a big difference",
          "It would also be nice to ~",
          "If visitors feel ~, they will ~"
        ]
      }
    ]
  },
  {
    "id": "s20",
    "type": "Q5-7",
    "title": "Watching sports",
    "context": "Imagine that a sports channel is doing research in your area. You have agreed to participate in a telephone interview about watching sports.",
    "questions": [
      {
        "q": "What sport do you like to watch, and how often do you watch it?",
        "prep": 3,
        "time": 15,
        "model": "I like to watch baseball. I watch games about three times a week during the season.",
        "expressions": [
          "I like to watch ~",
          "during the season"
        ]
      },
      {
        "q": "Have you ever watched a game at a stadium? Tell me about it.",
        "prep": 3,
        "time": 15,
        "model": "Yes, I have. I went to a baseball stadium with my coworkers last summer, and the atmosphere was amazing.",
        "expressions": [
          "Yes, I have.",
          "the atmosphere was amazing"
        ]
      },
      {
        "q": "Do you think watching sports is a good way to spend free time? Why or why not?",
        "prep": 3,
        "time": 30,
        "model": "Yes, I think it is. Watching sports is exciting, and it helps me forget about work stress. It's also a great way to bond with others. For example, my father and I don't talk much, but when we watch a game together, we cheer for the same team and have a lot of fun. So I think it's a healthy way to relax.",
        "expressions": [
          "Yes, I think it is.",
          "a great way to bond with others",
          "cheer for the same team"
        ]
      }
    ]
  },
  {
    "id": "s21",
    "type": "Q5-7",
    "title": "Parks",
    "context": "Imagine that your city council is doing research in your area. You have agreed to participate in a telephone interview about parks in your area.",
    "questions": [
      {
        "q": "How far is the nearest park from your home, and how often do you go there?",
        "prep": 3,
        "time": 15,
        "model": "The nearest park is about a five-minute walk from my home. I go there two or three times a week.",
        "expressions": [
          "about a five-minute walk",
          "two or three times a week"
        ]
      },
      {
        "q": "What do you usually do when you go to a park?",
        "prep": 3,
        "time": 15,
        "model": "I usually take a walk or ride my bike. On weekends, I sometimes have a picnic there with my family.",
        "expressions": [
          "take a walk",
          "ride my bike",
          "have a picnic"
        ]
      },
      {
        "q": "If your city built a new park, what facilities would you like it to have? Why?",
        "prep": 3,
        "time": 30,
        "model": "I would like it to have a good walking trail and an outdoor exercise area. Many people in my city sit at their desks all day, so they need a safe place to exercise for free. It would also be great to have a small café and some shaded benches, so older people and families can rest comfortably. That way, everyone could enjoy the park.",
        "expressions": [
          "I would like it to have ~",
          "for free",
          "That way, everyone could ~"
        ]
      }
    ]
  },
  {
    "id": "s22",
    "type": "Q5-7",
    "title": "Grocery shopping",
    "context": "Imagine that a supermarket chain is doing research in your area. You have agreed to participate in a telephone interview about grocery shopping.",
    "questions": [
      {
        "q": "How often do you go grocery shopping, and where do you usually go?",
        "prep": 3,
        "time": 15,
        "model": "I go grocery shopping once a week. I usually go to a large supermarket near my apartment on Saturday mornings.",
        "expressions": [
          "once a week",
          "on Saturday mornings"
        ]
      },
      {
        "q": "Do you usually make a shopping list before you go? Why or why not?",
        "prep": 3,
        "time": 15,
        "model": "Yes, I usually make a list on my phone, because it helps me avoid buying things I don't need.",
        "expressions": [
          "it helps me avoid ~ing",
          "things I don't need"
        ]
      },
      {
        "q": "Would you be interested in a grocery delivery service? Why or why not?",
        "prep": 3,
        "time": 30,
        "model": "Yes, I would be very interested. I'm busy on weekdays, so a delivery service would save me a lot of time. I could order everything online at night and get it the next morning. Also, heavy items like water and rice are hard to carry home, so delivery would be very convenient. The only concern is freshness, but if the quality is good, I'd use it often.",
        "expressions": [
          "Yes, I would be very interested.",
          "would save me a lot of time",
          "The only concern is ~"
        ]
      }
    ]
  },
  {
    "id": "s23",
    "type": "Q5-7",
    "title": "Neighborhood",
    "context": "Imagine that a real estate company is doing research in your area. You have agreed to participate in a telephone interview about neighborhoods.",
    "questions": [
      {
        "q": "How long have you lived in your current neighborhood?",
        "prep": 3,
        "time": 15,
        "model": "I've lived in my current neighborhood for about six years. I moved here when I started my job.",
        "expressions": [
          "I've lived ~ for about ~",
          "I moved here when ~"
        ]
      },
      {
        "q": "What do you like most about your neighborhood?",
        "prep": 3,
        "time": 15,
        "model": "What I like most is that it's quiet and there are many convenient stores and restaurants within walking distance.",
        "expressions": [
          "What I like most is that ~",
          "within walking distance"
        ]
      },
      {
        "q": "What would you change about your neighborhood if you could? Why?",
        "prep": 3,
        "time": 30,
        "model": "If I could, I would add more parking spaces. In the evening, it's very hard to find a place to park, so people often park on the street, and it's dangerous for children walking home. I would also like to have a small library nearby, because the nearest one is quite far. These changes would make my neighborhood safer and more comfortable.",
        "expressions": [
          "If I could, I would ~",
          "it's dangerous for ~",
          "These changes would make ~"
        ]
      }
    ]
  },
  {
    "id": "s24",
    "type": "Q5-7",
    "title": "Clothing",
    "context": "Imagine that a fashion company is doing research in your area. You have agreed to participate in a telephone interview about buying clothes.",
    "questions": [
      {
        "q": "How often do you buy new clothes, and where do you usually buy them?",
        "prep": 3,
        "time": 15,
        "model": "I buy new clothes about once a month. I usually buy them online, but sometimes I go to department stores.",
        "expressions": [
          "about once a month",
          "I usually ~, but sometimes ~"
        ]
      },
      {
        "q": "What is more important to you when buying clothes: price or style?",
        "prep": 3,
        "time": 15,
        "model": "For me, price is more important. I try to buy simple, good-quality clothes that I can wear for many years.",
        "expressions": [
          "For me, ~ is more important",
          "I try to ~",
          "for many years"
        ]
      },
      {
        "q": "Do you think people should buy fewer clothes to protect the environment? Why or why not?",
        "prep": 3,
        "time": 30,
        "model": "Yes, I think so. Making clothes uses a lot of water and energy, and many cheap clothes are thrown away after only a few uses. If people buy fewer but better clothes, there will be much less waste. For example, I recently started buying second-hand jackets, and I've saved money too. So buying less is good for both the planet and our wallets.",
        "expressions": [
          "Yes, I think so.",
          "thrown away after only a few uses",
          "good for both ~ and ~"
        ]
      }
    ]
  },
  {
    "id": "s25",
    "type": "Q5-7",
    "title": "Gifts",
    "context": "Imagine that a marketing firm is doing research in your area. You have agreed to participate in a telephone interview about giving gifts.",
    "questions": [
      {
        "q": "When was the last time you bought a gift, and who was it for?",
        "prep": 3,
        "time": 15,
        "model": "The last time I bought a gift was last week. It was a scarf for my mother's birthday.",
        "expressions": [
          "The last time I bought a gift was ~",
          "for my mother's birthday"
        ]
      },
      {
        "q": "Do you usually buy gifts online or in stores?",
        "prep": 3,
        "time": 15,
        "model": "I usually buy gifts online, because there are more choices and they can be delivered directly to the person.",
        "expressions": [
          "there are more choices",
          "delivered directly to ~"
        ]
      },
      {
        "q": "Do you think gift cards are a good present? Why or why not?",
        "prep": 3,
        "time": 30,
        "model": "Yes, I think gift cards are a good present. First, the person can choose exactly what they want, so the gift is never wasted. Second, they are convenient for busy people, because you can buy and send them in a few minutes. However, for close family members, I prefer to choose a gift myself, because it feels more personal and thoughtful.",
        "expressions": [
          "the gift is never wasted",
          "However, for ~, I prefer ~",
          "more personal and thoughtful"
        ]
      }
    ]
  },
];

window.Q11_PROMPTS = [
  {
    id: "o01", type: "Q11", title: "Working from home",
    prompt: "Do you agree or disagree with the following statement? Companies should allow employees to work from home. Give specific reasons and examples to support your opinion.",
    prep: 45, time: 60,
    model: "I agree that companies should allow employees to work from home, for two main reasons. First, it saves a lot of time and energy. For example, my friend used to spend almost two hours on the subway every day, and she was already tired when she got to the office. After her company allowed remote work, she could use that time to exercise and sleep more, and her work actually improved. Second, many people can concentrate better at home. Offices are often noisy because of phone calls and conversations, but at home it is easier to focus on difficult tasks. For these reasons, I believe working from home benefits both employees and companies.",
    expressions: ["I agree that ~, for two main reasons.", "For example, ~", "For these reasons, I believe ~"],
  },
  {
    id: "o02", type: "Q11", title: "Learning a new skill",
    prompt: "Which is a better way to learn a new skill: taking a class with a teacher, or learning on your own using online videos? Give specific reasons and examples to support your opinion.",
    prep: 45, time: 60,
    model: "In my opinion, taking a class with a teacher is a better way to learn a new skill. The main reason is that a teacher can give you immediate feedback. When I learned to swim, my instructor quickly noticed that I was breathing at the wrong time and showed me how to fix it. If I had only watched videos, I might have practiced the wrong way for months. Another reason is motivation. When you have a fixed class schedule and classmates, it's harder to skip practice. Online videos are convenient and cheap, but for real progress, I think a teacher is more effective.",
    expressions: ["In my opinion, ~ is a better way to ~", "The main reason is that ~", "Another reason is ~"],
  },
  {
    id: "o03", type: "Q11", title: "Part-time jobs for students",
    prompt: "Do you agree or disagree with the following statement? University students should have a part-time job while they study. Give specific reasons and examples to support your opinion.",
    prep: 45, time: 60,
    model: "I agree that university students should have a part-time job. First, a part-time job teaches responsibility and time management. When I worked at a bookstore during university, I had to balance my shifts with my assignments, and I learned how to plan my week carefully. Second, students can gain real work experience, which helps them when they look for a full-time job. Employers often prefer applicants who already know how to communicate with customers and coworkers. Of course, students shouldn't work too many hours, but a few hours a week can be very valuable.",
    expressions: ["First, ~ teaches ~", "gain real work experience", "Of course, ~, but ~"],
  },
  {
    id: "o04", type: "Q11", title: "A good manager",
    prompt: "What is the most important quality of a good manager? Choose one of the following and explain why: good communication skills, fairness, or expert knowledge. Give specific reasons and examples to support your opinion.",
    prep: 45, time: 60,
    model: "I think good communication skills are the most important quality of a good manager. A manager has to explain goals and give clear instructions to the team. If the instructions are unclear, employees waste time and make mistakes. For example, at my previous job, my manager held a short meeting every Monday to explain the week's priorities, so everyone knew exactly what to do. Also, good communicators listen to their employees' concerns, which builds trust. Fairness and knowledge are important too, but without communication, a team cannot work well together.",
    expressions: ["I think ~ is the most important quality of ~", "If ~, employees ~", "~ are important too, but ~"],
  },
  {
    id: "o05", type: "Q11", title: "Free lunch at work",
    prompt: "Do you agree or disagree with the following statement? Companies should provide free lunches for their employees. Give specific reasons and examples to support your opinion.",
    prep: 45, time: 60,
    model: "I agree that companies should provide free lunches for their employees. First, it helps employees save money. Lunch prices have gone up a lot recently, and spending ten thousand won every day adds up quickly. Second, eating together in the company cafeteria gives coworkers a chance to talk and get to know each other. At my friend's company, people from different departments often share tables at lunch, and it has made teamwork easier. Although it costs money for the company, I think happier and closer employees will work harder in return.",
    expressions: ["it helps employees save money", "adds up quickly", "Although ~, I think ~"],
  },
  {
    id: "o06", type: "Q11", title: "City or countryside",
    prompt: "Is it better to live in a big city or in the countryside? Give specific reasons and examples to support your opinion.",
    prep: 45, time: 60,
    model: "I think it's better to live in a big city. The first reason is convenience. In a city, hospitals, supermarkets, and public transportation are all close by. For example, I can take the subway to work in twenty minutes, and I can get to a hospital quickly if I get sick. The second reason is opportunity. Big cities have more jobs, more schools, and more cultural events like concerts and exhibitions. The countryside is quieter and has cleaner air, but for me, the convenience and opportunities of a city are more important.",
    expressions: ["The first reason is ~", "are all close by", "~, but for me, ~ are more important"],
  },
  {
    id: "o07", type: "Q11", title: "Social media",
    prompt: "Do you agree or disagree with the following statement? Social media does more harm than good. Give specific reasons and examples to support your opinion.",
    prep: 45, time: 60,
    model: "I disagree with the statement. I think social media does more good than harm. First, it helps people stay connected. My cousin lives in Canada, but thanks to social media, I can see her daily life and talk to her easily. Second, it's a useful source of information. Small businesses can advertise for free, and people can quickly learn about local news or events. Of course, some people spend too much time on it or see false information, but I think that's a problem of how we use it, not the tool itself.",
    expressions: ["I disagree with the statement.", "thanks to ~", "that's a problem of how we use it"],
  },
  {
    id: "o08", type: "Q11", title: "Salary or work-life balance",
    prompt: "When choosing a job, which is more important: a high salary or a good work-life balance? Give specific reasons and examples to support your opinion.",
    prep: 45, time: 60,
    model: "For me, a good work-life balance is more important than a high salary. If you work long hours every day, you have no time for your family, hobbies, or health. For example, one of my friends got a well-paid job, but he worked until ten every night and finally quit after a year because he was exhausted. On the other hand, when you have enough free time, you feel happier and you can actually do better work. Money is important, of course, but I think health and happiness last longer.",
    expressions: ["For me, ~ is more important than ~", "On the other hand, ~", "Money is important, of course, but ~"],
  },
  {
    "id": "o09",
    "type": "Q11",
    "title": "Large or small company",
    "prompt": "Do you agree or disagree with the following statement? It is better to work for a large company than a small company. Give specific reasons and examples to support your opinion.",
    "prep": 45,
    "time": 60,
    "model": "I agree that it is better to work for a large company, for two reasons. First, large companies usually offer more stable jobs and better benefits, such as health insurance and paid training programs. Second, they provide more opportunities to grow. For example, my cousin works at a big electronics company, and she has moved to three different departments in five years, learning new skills each time. Small companies can be flexible and friendly, but for long-term career growth, I think a large company is the better choice.",
    "expressions": [
      "I agree that ~, for two reasons.",
      "offer more stable jobs",
      "for long-term career growth"
    ]
  },
  {
    "id": "o10",
    "type": "Q11",
    "title": "Learning languages early",
    "prompt": "Do you agree or disagree with the following statement? Children should start learning a foreign language at an early age. Give specific reasons and examples to support your opinion.",
    "prep": 45,
    "time": 60,
    "model": "I agree that children should start learning a foreign language early. First, young children learn pronunciation much more naturally than adults. My nephew started English at age five, and now his accent sounds almost like a native speaker's. Second, learning a language early gives children more confidence later, because English won't feel like a difficult school subject. Of course, it should be fun, like songs and games, not stressful tests. But overall, starting early is a big advantage.",
    "expressions": [
      "much more naturally than ~",
      "gives children more confidence",
      "But overall, ~"
    ]
  },
  {
    "id": "o11",
    "type": "Q11",
    "title": "Traveling alone or in a group",
    "prompt": "Which do you prefer: traveling alone or traveling with a group of people? Give specific reasons and examples to support your opinion.",
    "prep": 45,
    "time": 60,
    "model": "I prefer traveling with a group of people. The main reason is that it's more fun to share experiences. When I traveled to Jeju Island with my friends, we laughed together, tried new food, and still talk about that trip. Another reason is safety and cost. In a group, you can help each other if something goes wrong, and you can split the cost of hotels and taxis. Traveling alone gives you freedom, but I enjoy trips more when I'm with others.",
    "expressions": [
      "I prefer ~ing",
      "split the cost of ~",
      "~ gives you freedom, but ~"
    ]
  },
  {
    "id": "o12",
    "type": "Q11",
    "title": "Casual clothes at work",
    "prompt": "Do you agree or disagree with the following statement? Employees should be allowed to wear casual clothes at work. Give specific reasons and examples to support your opinion.",
    "prep": 45,
    "time": 60,
    "model": "I agree that employees should be allowed to wear casual clothes at work. First, comfortable clothes help people focus on their work instead of feeling uncomfortable all day. Second, it saves time and money, because employees don't have to buy expensive suits or iron shirts every morning. For example, my company changed to a casual dress code last year, and many coworkers said they felt more relaxed and creative. Of course, people can still dress formally for important client meetings.",
    "expressions": [
      "help people focus on ~",
      "it saves time and money",
      "Of course, people can still ~"
    ]
  },
  {
    "id": "o13",
    "type": "Q11",
    "title": "Choosing a place to live",
    "prompt": "When choosing a place to live, which is the most important factor: price, location, or size? Give specific reasons and examples to support your opinion.",
    "prep": 45,
    "time": 60,
    "model": "I think location is the most important factor. If your home is close to your workplace, you can save hours of commuting every week and use that time to rest or exercise. Also, a good location usually means convenient facilities nearby, such as supermarkets, hospitals, and subway stations. For example, I moved closer to my office last year, and my life became much less stressful. Price and size matter too, but a good location improves your daily life the most.",
    "expressions": [
      "I think ~ is the most important factor.",
      "save hours of commuting",
      "~ improves your daily life the most"
    ]
  },
  {
    "id": "o14",
    "type": "Q11",
    "title": "Required volunteer work",
    "prompt": "Do you agree or disagree with the following statement? High school students should be required to do volunteer work. Give specific reasons and examples to support your opinion.",
    "prep": 45,
    "time": 60,
    "model": "I agree that high school students should be required to do volunteer work. First, volunteering teaches students to care about other people and their community. When I volunteered at a local library, I saw how much small actions can help others. Second, it gives students real experience outside the classroom, such as teamwork and communication skills. These skills are useful when they apply to universities or jobs. Even a few hours a month can make a big difference.",
    "expressions": [
      "teaches students to ~",
      "real experience outside the classroom",
      "can make a big difference"
    ]
  },
  {
    "id": "o15",
    "type": "Q11",
    "title": "Saving money or experiences",
    "prompt": "Is it better to save money for the future or to spend money on experiences like travel? Give specific reasons and examples to support your opinion.",
    "prep": 45,
    "time": 60,
    "model": "In my opinion, it is better to save money for the future. The main reason is security. Unexpected things can happen, like losing a job or getting sick, and savings help you handle those situations without panic. Another reason is that saving now allows bigger goals later, such as buying a home. Of course, experiences like travel are valuable, so I think we should spend a little on them. But the priority should be saving.",
    "expressions": [
      "In my opinion, it is better to ~",
      "The main reason is ~",
      "But the priority should be ~"
    ]
  },
  {
    "id": "o16",
    "type": "Q11",
    "title": "Technology and social life",
    "prompt": "Do you agree or disagree with the following statement? Technology has made people less social. Give specific reasons and examples to support your opinion.",
    "prep": 45,
    "time": 60,
    "model": "I agree that technology has made people less social in many ways. First, people spend a lot of time on their phones, even when they are with friends or family. At restaurants, I often see groups of people looking at their screens instead of talking to each other. Second, many daily activities are now done online, such as shopping and banking, so we have fewer chances to talk with people face to face. Technology is convenient, but we need to put our phones down sometimes.",
    "expressions": [
      "in many ways",
      "instead of ~ing",
      "face to face"
    ]
  },
  {
    "id": "o17",
    "type": "Q11",
    "title": "Online or in-person meetings",
    "prompt": "Which is more effective for teamwork: face-to-face meetings or online video meetings? Give specific reasons and examples to support your opinion.",
    "prep": 45,
    "time": 60,
    "model": "I think face-to-face meetings are more effective for teamwork. First, communication is clearer in person, because we can see each other's facial expressions and body language. In online meetings, people often stay silent or have connection problems. Second, meeting in person builds stronger relationships. For example, my team used to meet only online, but after we started meeting in the office once a week, we began sharing ideas more freely. Online meetings are convenient, but in-person meetings work better for teams.",
    "expressions": [
      "communication is clearer in person",
      "builds stronger relationships",
      "~ are convenient, but ~ work better"
    ]
  },
  {
    "id": "o18",
    "type": "Q11",
    "title": "Four-day workweek",
    "prompt": "Do you agree or disagree with the following statement? Companies should give employees a four-day workweek. Give specific reasons and examples to support your opinion.",
    "prep": 45,
    "time": 60,
    "model": "I agree that companies should give employees a four-day workweek. First, employees would have more time to rest, so they would come back to work with more energy and fewer mistakes. Second, it would improve work-life balance, giving people time for family, hobbies, and health. I read about a company that tried a four-day week and found that productivity actually went up. Of course, it may not work for every industry, but many office jobs could try it.",
    "expressions": [
      "would have more time to ~",
      "productivity actually went up",
      "it may not work for every ~"
    ]
  },
  {
    "id": "o19",
    "type": "Q11",
    "title": "Reducing stress",
    "prompt": "What is the best way to reduce stress: exercising, enjoying a hobby, or spending time with friends? Give specific reasons and examples to support your opinion.",
    "prep": 45,
    "time": 60,
    "model": "I think exercising is the best way to reduce stress. When you exercise, your body releases chemicals that make you feel happier and calmer. For example, when I have a stressful day at work, I go jogging for thirty minutes, and afterward my mind feels clear. Exercise also improves sleep, which helps you handle stress better the next day. Hobbies and friends are helpful too, but exercise is good for both your body and your mind.",
    "expressions": [
      "I think ~ is the best way to ~",
      "my mind feels clear",
      "good for both your body and your mind"
    ]
  },
  {
    "id": "o20",
    "type": "Q11",
    "title": "Reading the news daily",
    "prompt": "Do you agree or disagree with the following statement? It is important to read or watch the news every day. Give specific reasons and examples to support your opinion.",
    "prep": 45,
    "time": 60,
    "model": "I agree that it is important to follow the news every day. First, the news helps us make better decisions in daily life. For example, if I know that interest rates are rising, I can plan my savings and loans more carefully. Second, knowing current events helps us take part in conversations at work and with friends. It doesn't take long. Just ten minutes of headlines in the morning is enough to stay informed.",
    "expressions": [
      "helps us make better decisions",
      "take part in conversations",
      "is enough to stay informed"
    ]
  },
  {
    "id": "o21",
    "type": "Q11",
    "title": "Buying or renting a home",
    "prompt": "Is it better to buy a home or to rent a home? Give specific reasons and examples to support your opinion.",
    "prep": 45,
    "time": 60,
    "model": "I think it is better to buy a home if possible. The main reason is stability. When you own your home, you don't have to worry about moving every two years or your rent suddenly increasing. Another reason is that a home can be a good long-term investment, because its value often goes up over time. For example, my parents bought their apartment twenty years ago, and now it is their most valuable asset. Renting is more flexible, but owning gives peace of mind.",
    "expressions": [
      "The main reason is stability.",
      "a good long-term investment",
      "~ gives peace of mind"
    ]
  },
  {
    "id": "o22",
    "type": "Q11",
    "title": "Free public transportation",
    "prompt": "Do you agree or disagree with the following statement? Public transportation should be free for everyone. Give specific reasons and examples to support your opinion.",
    "prep": 45,
    "time": 60,
    "model": "I agree that public transportation should be free. First, if buses and subways were free, more people would leave their cars at home, which would reduce traffic and air pollution. Second, it would help people with low incomes, because transportation costs can be a big part of their monthly budget. For example, students and older people often travel by bus every day. Of course, the government would need money to pay for it, but the benefits for the city would be worth it.",
    "expressions": [
      "If ~ were free, more people would ~",
      "reduce traffic and air pollution",
      "the benefits would be worth it"
    ]
  },
  {
    "id": "o23",
    "type": "Q11",
    "title": "Online shopping and stores",
    "prompt": "Do you agree or disagree with the following statement? In the future, online shopping will completely replace traditional stores. Give specific reasons and examples to support your opinion.",
    "prep": 45,
    "time": 60,
    "model": "I disagree with this statement. Online shopping is growing quickly, but I don't think it will completely replace traditional stores. First, for some products, like clothes, shoes, and furniture, people want to see, touch, and try them before buying. Second, shopping in stores is also a social activity. Many people enjoy going to a mall with friends or family on the weekend. So I think stores will change, but they will not disappear.",
    "expressions": [
      "I disagree with this statement.",
      "see, touch, and try them",
      "stores will change, but they will not disappear"
    ]
  },
  {
    "id": "o24",
    "type": "Q11",
    "title": "A good coworker",
    "prompt": "What is the most important quality of a good coworker? Choose one: being responsible, being friendly, or being helpful. Give specific reasons and examples to support your opinion.",
    "prep": 45,
    "time": 60,
    "model": "I think being responsible is the most important quality of a good coworker. In teamwork, everyone depends on each other. If one person misses a deadline, the whole team has to work overtime to fix it. For example, at my last job, one coworker always finished his part on time, so we could trust him completely, and our projects went smoothly. Being friendly and helpful is nice, but without responsibility, a team cannot succeed.",
    "expressions": [
      "everyone depends on each other",
      "miss a deadline",
      "without ~, a team cannot succeed"
    ]
  },
  {
    "id": "o25",
    "type": "Q11",
    "title": "Changing jobs often",
    "prompt": "Do you agree or disagree with the following statement? People should change jobs often to develop their careers. Give specific reasons and examples to support your opinion.",
    "prep": 45,
    "time": 60,
    "model": "I disagree that people should change jobs often. First, staying at one company for several years helps you build deep skills and a strong reputation. Employers value people who can show long-term results. Second, changing jobs too often can look negative on a résumé, because companies may think you will leave them quickly too. For example, my friend changed jobs four times in three years, and now interviewers always ask him why. Changing jobs is fine sometimes, but not too often.",
    "expressions": [
      "build deep skills",
      "look negative on a résumé",
      "~ is fine sometimes, but not too often"
    ]
  },
];
