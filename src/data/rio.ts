// Facts only from veon/client.json: C-053 (address → phone), products_services[1] (hours), C-005, C-006, C-007.
export interface Sadok {
  id: string;
  number: string;
  street: string;
  city: string;
  address: string;
  line: string;
  place: string;
  hours: string;
  opens: string;
  phone: string;
  tel: string;
  map: string;
}

const map = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

export const sadky: Sadok[] = [
  {
    id: "sadok-lychakivska",
    number: "33а",
    street: "Личаківська",
    city: "Львів",
    address: "м. Львів, вул. Личаківська, 33а",
    line: "вул. Личаківська, 33а",
    place: "м. Львів",
    hours: "пн–пт 8:30–19:00",
    opens: "08:30",
    phone: "+380 67 181 70 01",
    tel: "+380671817001",
    map: map("Львів, вулиця Личаківська, 33а"),
  },
  {
    id: "sadok-stryjska",
    number: "45а",
    street: "Стрийська",
    city: "Львів",
    address: "м. Львів, вул. Стрийська, 45а",
    line: "вул. Стрийська, 45а",
    place: "м. Львів",
    hours: "пн–пт 8:00–19:00",
    opens: "08:00",
    phone: "+380 68 181 70 07",
    tel: "+380681817007",
    map: map("Львів, вулиця Стрийська, 45а"),
  },
  {
    id: "sadok-bryukhovychi",
    number: "13а",
    street: "Брюховичі",
    city: "Брюховичі",
    address: "Брюховичі, вул. Вербова, 13а",
    line: "вул. Вербова, 13а",
    place: "Брюховичі",
    hours: "пн–пт 8:00–19:00",
    opens: "08:00",
    phone: "+380 98 639 37 74",
    tel: "+380986393774",
    map: map("Брюховичі, вулиця Вербова, 13а"),
  },
];

export const email = "kids.rio2015@gmail.com";

export const socials = [
  { name: "Instagram", url: "https://www.instagram.com/kids_rio/" },
  { name: "Facebook", url: "https://www.facebook.com/kids.rio.lviv/" },
];

export const priceNote = "Вартість і вільні місця — за телефоном вашого садка.";
export const futureNote = "Розділ у розробці";
export const applyNote = "Онлайн-заявка з’явиться в повній версії сайту";
