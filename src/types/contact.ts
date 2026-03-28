export type ContactPageHeroCopy = {
  badge: string;
  titleLineOne: string;
  titleLineTwo: string;
  titleAccent: string;
  description: string;
};

export type ContactInfoCardCopy = {
  title: string;
  description: string;
};

export type ContactPageCardsCopy = {
  message: ContactInfoCardCopy;
  call: ContactInfoCardCopy;
  address: ContactInfoCardCopy;
};

export type ContactPageFormFieldsCopy = {
  firstName: string;
  lastName: string;
  email: string;
  address: string;
};

export type ContactPageFormPlaceholdersCopy = {
  firstName: string;
  lastName: string;
  email: string;
  address: string;
};

export type ContactPageFormCopy = {
  title: string;
  description: string;
  fields: ContactPageFormFieldsCopy;
  placeholders: ContactPageFormPlaceholdersCopy;
  send: string;
  privacy: string;
  mailSubject: string;
};

export type ContactPageFaqItem = {
  question: string;
  answer: string;
};

export type ContactPageFaqCopy = {
  title: string;
  items: ContactPageFaqItem[];
};

export type ContactPageCopy = {
  hero: ContactPageHeroCopy;
  cards: ContactPageCardsCopy;
  form: ContactPageFormCopy;
  faq: ContactPageFaqCopy;
};
