'use strict';

const PREFIX = 'vansh-cuisine-360-v4-';
const CACHE = PREFIX + '2026-12-19-v4-prod-31';

const CORE = [
  './',
  './index.html',
  './style.css',
  './firebase-client.js',
  './app.js',
  './menu-data.json',
  './dish-images-manifest.json',
  './manifest.json',
  './robots.txt',
  './sitemap.xml',
  './assets/icons/icon-192.svg',
  './assets/icons/icon-512.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/images/hero-feast.webp',
  './assets/images/hero-feast-sm.webp',
  './assets/images/dining-ambience.webp',
  './assets/images/dining-ambience-sm.webp',
  './assets/images/cat-burger.webp',
  './assets/images/cat-burger-sm.webp',
  './assets/images/cat-pizza.webp',
  './assets/images/cat-pizza-sm.webp',
  './assets/images/cat-pasta.webp',
  './assets/images/cat-pasta-sm.webp',
  './assets/images/cat-sandwich.webp',
  './assets/images/cat-sandwich-sm.webp',
  './assets/images/cat-momos.webp',
  './assets/images/cat-momos-sm.webp',
  './assets/images/cat-milkshakes.webp',
  './assets/images/cat-milkshakes-sm.webp',
  './assets/images/cat-dosa.webp',
  './assets/images/cat-dosa-sm.webp',
  './assets/images/cat-main-course.webp',
  './assets/images/cat-main-course-sm.webp',
  './assets/images/cat-thali.webp',
  './assets/images/cat-thali-sm.webp',
  './assets/images/cat-rice-biryani.webp',
  './assets/images/cat-rice-biryani-sm.webp',
  './assets/images/cat-eggless-cakes.webp',
  './assets/images/cat-eggless-cakes-sm.webp',
  './assets/images/cat-mocktails.webp',
  './assets/images/cat-mocktails-sm.webp',
  './assets/images/cat-pav-bhaji.webp',
  './assets/images/cat-pav-bhaji-sm.webp',
  './assets/images/cat-starters.webp',
  './assets/images/cat-starters-sm.webp',
  './assets/images/cat-breads.webp',
  './assets/images/cat-breads-sm.webp',
  './assets/images/cat-soup-noodles.webp',
  './assets/images/cat-soup-noodles-sm.webp',
  './assets/images/cat-kulhad-lassi.webp',
  './assets/images/cat-kulhad-lassi-sm.webp',
  './assets/images/cat-indian-feast.webp',
  './assets/images/cat-indian-feast-sm.webp',
  './assets/images/cat-coffee-chai.webp',
  './assets/images/cat-coffee-chai-sm.webp',
  './assets/images/cat-juice.webp',
  './assets/images/cat-juice-sm.webp',
  './assets/images/cat-soup.webp',
  './assets/images/cat-soup-sm.webp',
  './assets/images/cat-chole-feast.webp',
  './assets/images/cat-chole-feast-sm.webp',
  './assets/images/cat-garlic-sides.webp',
  './assets/images/cat-garlic-sides-sm.webp',
  './assets/images/cat-hotdog.webp',
  './assets/images/cat-hotdog-sm.webp',
  './assets/images/dish-fruit-cake.webp',
  './assets/images/dish-fruit-cake-sm.webp',
  './assets/images/dish-fries-nachos.webp',
  './assets/images/dish-fries-nachos-sm.webp',
  './assets/images/dish-palak-sabzi.webp',
  './assets/images/dish-palak-sabzi-sm.webp',
  './assets/images/dish-manchurian-sizzler.webp',
  './assets/images/dish-manchurian-sizzler-sm.webp',
  './assets/images/dish-papad-raita.webp',
  './assets/images/dish-papad-raita-sm.webp',
  './assets/images/dish-fruit-shakes.webp',
  './assets/images/dish-fruit-shakes-sm.webp',
  './assets/images/dishes/breads_toast_cheese_and_chilly_toast_unique-sm.webp',
  './assets/images/dishes/breads_toast_cheese_and_chilly_toast_unique.webp',
  './assets/images/dishes/breads_toast_heaven_nutella_toast_unique-sm.webp',
  './assets/images/dishes/breads_toast_heaven_nutella_toast_unique.webp',
  './assets/images/dishes/breads_toast_mumbai_se_aya_mera_toast_unique-sm.webp',
  './assets/images/dishes/breads_toast_mumbai_se_aya_mera_toast_unique.webp',
  './assets/images/dishes/breads_toast_paneer_toast_unique-sm.webp',
  './assets/images/dishes/breads_toast_paneer_toast_unique.webp',
  './assets/images/dishes/breads_toast_pizza_sandwich_unique-sm.webp',
  './assets/images/dishes/breads_toast_pizza_sandwich_unique.webp',
  './assets/images/dishes/breads_toast_spicy_bbq_sandwich_unique-sm.webp',
  './assets/images/dishes/breads_toast_spicy_bbq_sandwich_unique.webp',
  './assets/images/dishes/breads_toast_vegetable_cheese_grilled_sandwich_unique-sm.webp',
  './assets/images/dishes/breads_toast_vegetable_cheese_grilled_sandwich_unique.webp',
  './assets/images/dishes/burger_double_patty_mega_burger_unique-sm.webp',
  './assets/images/dishes/burger_double_patty_mega_burger_unique.webp',
  './assets/images/dishes/burger_double_patty_mega_burger_with_cheese_french_fries_unique-sm.webp',
  './assets/images/dishes/burger_double_patty_mega_burger_with_cheese_french_fries_unique.webp',
  './assets/images/dishes/burger_double_patty_mega_burger_with_cheese_unique-sm.webp',
  './assets/images/dishes/burger_double_patty_mega_burger_with_cheese_unique.webp',
  './assets/images/dishes/burger_extra_cheese_burger_unique-sm.webp',
  './assets/images/dishes/burger_extra_cheese_burger_unique.webp',
  './assets/images/dishes/burger_extra_cheese_burger_with_french_fries_unique-sm.webp',
  './assets/images/dishes/burger_extra_cheese_burger_with_french_fries_unique.webp',
  './assets/images/dishes/burger_french_fries_unique-sm.webp',
  './assets/images/dishes/burger_french_fries_unique.webp',
  './assets/images/dishes/burger_paneer_burger_unique-sm.webp',
  './assets/images/dishes/burger_paneer_burger_unique.webp',
  './assets/images/dishes/burger_paneer_burger_with_cheese_french_fries_unique-sm.webp',
  './assets/images/dishes/burger_paneer_burger_with_cheese_french_fries_unique.webp',
  './assets/images/dishes/burger_paneer_burger_with_cheese_unique-sm.webp',
  './assets/images/dishes/burger_paneer_burger_with_cheese_unique.webp',
  './assets/images/dishes/burger_potato_cheese_blast_burger_unique-sm.webp',
  './assets/images/dishes/burger_potato_cheese_blast_burger_unique.webp',
  './assets/images/dishes/burger_potato_cheese_blast_burger_with_cheese_french_fries_unique-sm.webp',
  './assets/images/dishes/burger_potato_cheese_blast_burger_with_cheese_french_fries_unique.webp',
  './assets/images/dishes/burger_potato_cheese_blast_burger_with_cheese_unique-sm.webp',
  './assets/images/dishes/burger_potato_cheese_blast_burger_with_cheese_unique.webp',
  './assets/images/dishes/burger_veggie_burger_unique-sm.webp',
  './assets/images/dishes/burger_veggie_burger_unique.webp',
  './assets/images/dishes/burger_veggie_burger_with_cheese_french_fries_unique-sm.webp',
  './assets/images/dishes/burger_veggie_burger_with_cheese_french_fries_unique.webp',
  './assets/images/dishes/burger_veggie_burger_with_cheese_unique-sm.webp',
  './assets/images/dishes/burger_veggie_burger_with_cheese_unique.webp',
  './assets/images/dishes/coffee_cold_coffee_unique-sm.webp',
  './assets/images/dishes/coffee_cold_coffee_unique.webp',
  './assets/images/dishes/coffee_cold_coffee_with_ice_cream_unique-sm.webp',
  './assets/images/dishes/coffee_cold_coffee_with_ice_cream_unique.webp',
  './assets/images/dishes/coffee_hot_coffee_unique-sm.webp',
  './assets/images/dishes/coffee_hot_coffee_unique.webp',
  './assets/images/dishes/dosa_cheese_dosa_unique-sm.webp',
  './assets/images/dishes/dosa_cheese_dosa_unique.webp',
  './assets/images/dishes/dosa_masala_dosa_unique-sm.webp',
  './assets/images/dishes/dosa_masala_dosa_unique.webp',
  './assets/images/dishes/dosa_paneer_dosa_unique-sm.webp',
  './assets/images/dishes/dosa_paneer_dosa_unique.webp',
  './assets/images/dishes/dosa_sada_dosa_unique-sm.webp',
  './assets/images/dishes/dosa_sada_dosa_unique.webp',
  './assets/images/dishes/eggless_cake_pine_apple_cake_1_kg_unique-sm.webp',
  './assets/images/dishes/eggless_cake_pine_apple_cake_1_kg_unique.webp',
  './assets/images/dishes/eggless_cake_tutti_fruti_cake_500_gm_unique-sm.webp',
  './assets/images/dishes/eggless_cake_tutti_fruti_cake_500_gm_unique.webp',
  './assets/images/dishes/hotdog_mushroom_hot_dog_unique-sm.webp',
  './assets/images/dishes/hotdog_mushroom_hot_dog_unique.webp',
  './assets/images/dishes/hotdog_paneer_hot_dog_unique-sm.webp',
  './assets/images/dishes/hotdog_paneer_hot_dog_unique.webp',
  './assets/images/dishes/hotdog_saucy_veg_hot_dog_unique-sm.webp',
  './assets/images/dishes/hotdog_saucy_veg_hot_dog_unique.webp',
  './assets/images/dishes/indian_food_dal_makhani_unique-sm.webp',
  './assets/images/dishes/indian_food_dal_makhani_unique.webp',
  './assets/images/dishes/indian_food_kadai_paneer_unique-sm.webp',
  './assets/images/dishes/indian_food_kadai_paneer_unique.webp',
  './assets/images/dishes/indian_food_matar_paneer_unique-sm.webp',
  './assets/images/dishes/indian_food_matar_paneer_unique.webp',
  './assets/images/dishes/indian_food_paneer_butter_masala_unique-sm.webp',
  './assets/images/dishes/indian_food_paneer_butter_masala_unique.webp',
  './assets/images/dishes/indian_food_shahi_paneer_unique-sm.webp',
  './assets/images/dishes/indian_food_shahi_paneer_unique.webp',
  './assets/images/dishes/main_course_chilli_baby_corn_unique-sm.webp',
  './assets/images/dishes/main_course_chilli_baby_corn_unique.webp',
  './assets/images/dishes/main_course_crispy_corn_honey_unique-sm.webp',
  './assets/images/dishes/main_course_crispy_corn_honey_unique.webp',
  './assets/images/dishes/main_course_fried_rice_unique-sm.webp',
  './assets/images/dishes/main_course_fried_rice_unique.webp',
  './assets/images/dishes/main_course_hakka_noodles_unique-sm.webp',
  './assets/images/dishes/main_course_hakka_noodles_unique.webp',
  './assets/images/dishes/main_course_manchurian_in_gravy_unique-sm.webp',
  './assets/images/dishes/main_course_manchurian_in_gravy_unique.webp',
  './assets/images/dishes/main_course_paneer_chilli_in_gravy_unique-sm.webp',
  './assets/images/dishes/main_course_paneer_chilli_in_gravy_unique.webp',
  './assets/images/dishes/main_course_paneer_fried_rice_unique-sm.webp',
  './assets/images/dishes/main_course_paneer_fried_rice_unique.webp',
  './assets/images/dishes/main_course_paneer_hakka_noodles_unique-sm.webp',
  './assets/images/dishes/main_course_paneer_hakka_noodles_unique.webp',
  './assets/images/dishes/main_course_paneer_schezwan_noodles_unique-sm.webp',
  './assets/images/dishes/main_course_paneer_schezwan_noodles_unique.webp',
  './assets/images/dishes/main_course_schezwan_fried_rice_unique-sm.webp',
  './assets/images/dishes/main_course_schezwan_fried_rice_unique.webp',
  './assets/images/dishes/main_course_soupy_noodles_unique-sm.webp',
  './assets/images/dishes/main_course_soupy_noodles_unique.webp',
  './assets/images/dishes/milkshake_banana_milk_shake_unique-sm.webp',
  './assets/images/dishes/milkshake_banana_milk_shake_unique.webp',
  './assets/images/dishes/milkshake_kit_kat_milk_shake_unique-sm.webp',
  './assets/images/dishes/milkshake_kit_kat_milk_shake_unique.webp',
  './assets/images/dishes/milkshake_orio_milk_shake_unique-sm.webp',
  './assets/images/dishes/milkshake_orio_milk_shake_unique.webp',
  './assets/images/dishes/papad_sides_roasted_papad_unique-sm.webp',
  './assets/images/dishes/papad_sides_roasted_papad_unique.webp',
  './assets/images/dishes/pasta_alfredo_pasta_white_sauce_unique-sm.webp',
  './assets/images/dishes/pasta_alfredo_pasta_white_sauce_unique.webp',
  './assets/images/dishes/pasta_arabita_pasta_red_sauce_unique-sm.webp',
  './assets/images/dishes/pasta_arabita_pasta_red_sauce_unique.webp',
  './assets/images/dishes/pasta_tomato_cream_pasta_unique-sm.webp',
  './assets/images/dishes/pasta_tomato_cream_pasta_unique.webp',
  './assets/images/dishes/pav_bhaji_cheese_pav_bhaji_unique-sm.webp',
  './assets/images/dishes/pav_bhaji_cheese_pav_bhaji_unique.webp',
  './assets/images/dishes/pav_bhaji_extra_pav_unique-sm.webp',
  './assets/images/dishes/pav_bhaji_extra_pav_unique.webp',
  './assets/images/dishes/pav_bhaji_paneer_pav_bhaji_unique-sm.webp',
  './assets/images/dishes/pav_bhaji_paneer_pav_bhaji_unique.webp',
  './assets/images/dishes/pav_bhaji_pav_bhaji_unique-sm.webp',
  './assets/images/dishes/pav_bhaji_pav_bhaji_unique.webp',
  './assets/images/dishes/pizza_capsicums_pizza_8_inches_unique-sm.webp',
  './assets/images/dishes/pizza_capsicums_pizza_8_inches_unique.webp',
  './assets/images/dishes/pizza_corn_pizza_8_inches_unique-sm.webp',
  './assets/images/dishes/pizza_corn_pizza_8_inches_unique.webp',
  './assets/images/dishes/pizza_hawaiian_pizza_8_inches_unique-sm.webp',
  './assets/images/dishes/pizza_hawaiian_pizza_8_inches_unique.webp',
  './assets/images/dishes/pizza_indo_masala_paneer_pizza_8_inches_unique-sm.webp',
  './assets/images/dishes/pizza_indo_masala_paneer_pizza_8_inches_unique.webp',
  './assets/images/dishes/pizza_mammaji_italian_pizza_8_inches_unique-sm.webp',
  './assets/images/dishes/pizza_mammaji_italian_pizza_8_inches_unique.webp',
  './assets/images/dishes/pizza_margarita_pizza_8_inches_unique-sm.webp',
  './assets/images/dishes/pizza_margarita_pizza_8_inches_unique.webp',
  './assets/images/dishes/pizza_onion_pizza_8_inches_unique-sm.webp',
  './assets/images/dishes/pizza_onion_pizza_8_inches_unique.webp',
  './assets/images/dishes/pizza_tomato_pizza_8_inches_unique-sm.webp',
  './assets/images/dishes/pizza_tomato_pizza_8_inches_unique.webp',
  './assets/images/dishes/pizza_veggie_lover_pizza_8_inches_unique-sm.webp',
  './assets/images/dishes/pizza_veggie_lover_pizza_8_inches_unique.webp',
  './assets/images/dishes/rice_biryani_paneer_biryani_unique-sm.webp',
  './assets/images/dishes/rice_biryani_paneer_biryani_unique.webp',
  './assets/images/dishes/rice_biryani_veg_biryani_unique-sm.webp',
  './assets/images/dishes/rice_biryani_veg_biryani_unique.webp',
  './assets/images/dishes/sandwich_paneer_cheese_sandwich_unique-sm.webp',
  './assets/images/dishes/sandwich_paneer_cheese_sandwich_unique.webp',
  './assets/images/dishes/sandwich_tandoori_cheese_sandwich_unique-sm.webp',
  './assets/images/dishes/sandwich_tandoori_cheese_sandwich_unique.webp',
  './assets/images/dishes/sandwich_tandoori_paneer_cheese_sandwich_unique-sm.webp',
  './assets/images/dishes/sandwich_tandoori_paneer_cheese_sandwich_unique.webp',
  './assets/images/dishes/sandwich_tandoori_paneer_sandwich_unique-sm.webp',
  './assets/images/dishes/sandwich_tandoori_paneer_sandwich_unique.webp',
  './assets/images/dishes/sandwich_vc_special_double_decker_s_sandwich_unique-sm.webp',
  './assets/images/dishes/sandwich_vc_special_double_decker_s_sandwich_unique.webp',
  './assets/images/dishes/sandwich_vegetable_grilled_sandwich_unique-sm.webp',
  './assets/images/dishes/sandwich_vegetable_grilled_sandwich_unique.webp',
  './assets/images/dishes/sides_garlic_bread_unique-sm.webp',
  './assets/images/dishes/sides_garlic_bread_unique.webp',
  './assets/images/dishes/sides_garlic_bread_with_cheese_unique-sm.webp',
  './assets/images/dishes/sides_garlic_bread_with_cheese_unique.webp',
  './assets/images/dishes/sides_open_italian_cheese_toast_unique-sm.webp',
  './assets/images/dishes/sides_open_italian_cheese_toast_unique.webp',
  './assets/images/dishes/sides_tomato_caper_bruschetta_unique-sm.webp',
  './assets/images/dishes/sides_tomato_caper_bruschetta_unique.webp',
  './assets/images/dishes/soup_cream_of_tomato_unique-sm.webp',
  './assets/images/dishes/soup_cream_of_tomato_unique.webp',
  './assets/images/dishes/soup_lemon_coriander_soup_unique-sm.webp',
  './assets/images/dishes/soup_lemon_coriander_soup_unique.webp',
  './assets/images/dishes/soup_manchow_unique-sm.webp',
  './assets/images/dishes/soup_manchow_unique.webp',
  './assets/images/dishes/soup_sweet_corn_unique-sm.webp',
  './assets/images/dishes/soup_sweet_corn_unique.webp',
  './assets/images/dishes/soup_veg_clear_soup_unique-sm.webp',
  './assets/images/dishes/soup_veg_clear_soup_unique.webp',
  './assets/images/dishes/starter_barbecue_paneer_satay_unique-sm.webp',
  './assets/images/dishes/starter_barbecue_paneer_satay_unique.webp',
  './assets/images/dishes/starter_cheese_corn_balls_unique-sm.webp',
  './assets/images/dishes/starter_cheese_corn_balls_unique.webp',
  './assets/images/dishes/starter_cheesy_french_fries_and_wedges_unique-sm.webp',
  './assets/images/dishes/starter_cheesy_french_fries_and_wedges_unique.webp',
  './assets/images/dishes/starter_chilly_potatoes_unique-sm.webp',
  './assets/images/dishes/starter_chilly_potatoes_unique.webp',
  './assets/images/dishes/starter_classic_salted_french_fries_unique-sm.webp',
  './assets/images/dishes/starter_classic_salted_french_fries_unique.webp',
  './assets/images/dishes/starter_herbed_potato_wedges_unique-sm.webp',
  './assets/images/dishes/starter_herbed_potato_wedges_unique.webp',
  './assets/images/dishes/starter_honey_chilly_potatoes_unique-sm.webp',
  './assets/images/dishes/starter_honey_chilly_potatoes_unique.webp',
  './assets/images/dishes/starter_hot_cheesy_vegetable_logs_unique-sm.webp',
  './assets/images/dishes/starter_hot_cheesy_vegetable_logs_unique.webp',
  './assets/images/dishes/starter_indo_chinese_paneer_chilly_unique-sm.webp',
  './assets/images/dishes/starter_indo_chinese_paneer_chilly_unique.webp',
  './assets/images/dishes/starter_nachos_with_cheese_unique-sm.webp',
  './assets/images/dishes/starter_nachos_with_cheese_unique.webp',
  './assets/images/dishes/starter_parky_parry_french_fries_unique-sm.webp',
  './assets/images/dishes/starter_parky_parry_french_fries_unique.webp',
  './assets/images/dishes/starter_potato_wedges_unique-sm.webp',
  './assets/images/dishes/starter_potato_wedges_unique.webp',
  './assets/images/dishes/thali_deluxe_thali_3_roti_2_sabzi_dal_rice_raita_salad_pap_unique-sm.webp',
  './assets/images/dishes/thali_deluxe_thali_3_roti_2_sabzi_dal_rice_raita_salad_pap_unique.webp',
  './assets/images/dishes/thali_special_thali_2_roti_paneer_sabzi_dal_rice_raita_sal_unique-sm.webp',
  './assets/images/dishes/thali_special_thali_2_roti_paneer_sabzi_dal_rice_raita_sal_unique.webp',
  './assets/images/dishes/wholesome_meal_a_hot_mess_unique-sm.webp',
  './assets/images/dishes/wholesome_meal_a_hot_mess_unique.webp',
  './assets/images/dishes/wholesome_meal_chinese_sizzler_unique-sm.webp',
  './assets/images/dishes/wholesome_meal_chinese_sizzler_unique.webp',
  './assets/images/dishes/wholesome_meal_tangy_pan_fried_noodles_unique-sm.webp',
  './assets/images/dishes/wholesome_meal_tangy_pan_fried_noodles_unique.webp'
];

const SCOPE = new URL(self.registration.scope);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(
      CORE.map(async path => {
        try {
          const url = new URL(path, SCOPE);
          const response = await fetch(url, { cache: 'reload' });
          if (response.ok) {
            await cache.put(url, response);
          }
        } catch (_err) {
          // Non-fatal individual asset fetch failure during install
        }
      })
    );
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter(
          key =>
            (key.startsWith(PREFIX) && key !== CACHE) ||
            key.startsWith('vansh-cuisine-360-v3-')
        )
        .map(key => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(SCOPE.href)) {
    return;
  }

  // Network-first for HTML navigation with offline fallback to cached index.html
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        if (fresh.ok) {
          const cache = await caches.open(CACHE);
          await cache.put(new URL('./index.html', SCOPE), fresh.clone());
        }
        return fresh;
      } catch (_err) {
        return (
          (await caches.match(new URL('./index.html', SCOPE))) ||
          new Response('Offline page unavailable', { status: 503 })
        );
      }
    })());
    return;
  }

  // Network-first for menu-data.json, JS, and CSS so code/menu updates appear immediately when online
  if (
    url.pathname.endsWith('menu-data.json') ||
    url.pathname.endsWith('dish-images-manifest.json') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css')
  ) {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        if (fresh.ok) {
          const cache = await caches.open(CACHE);
          await cache.put(req, fresh.clone());
        }
        return fresh;
      } catch (_err) {
        const cached = await caches.match(req);
        if (cached) return cached;
        if (url.pathname.endsWith('.json')) {
          return new Response('{"error":"Offline data unavailable"}', {
            status: 503,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        return new Response('Resource unavailable offline', { status: 503 });
      }
    })());
    return;
  }

  // Cache-first with background refresh for static assets & WebP photography
  event.respondWith((async () => {
    const cached = await caches.match(req);
    if (cached) return cached;
    try {
      const fresh = await fetch(req);
      if (fresh.ok) {
        const cache = await caches.open(CACHE);
        await cache.put(req, fresh.clone());
      }
      return fresh;
    } catch (_err) {
      if (url.pathname.endsWith('.json')) {
        return new Response('{"error":"Offline data unavailable"}', {
          status: 503,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      return new Response('Resource unavailable offline', { status: 503 });
    }
  })());
});