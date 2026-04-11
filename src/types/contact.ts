type ContactPageHeroCopy = {
  badge: string;
  titleLineOne: string;
  titleLineTwo: string;
  titleAccent: string;
  description: string;
};

type ContactInfoCardCopy = {
  title: string;
  description: string;
};

type ContactPageCardsCopy = {
  message: ContactInfoCardCopy;
  call: ContactInfoCardCopy;
  address: ContactInfoCardCopy;
};

type ContactPageFormFieldsCopy = {
  firstName: string;
  lastName: string;
  email: string;
  message: string;
};

type ContactPageFormPlaceholdersCopy = {
  firstName: string;
  lastName: string;
  email: string;
  message: string;
};

type ContactPageFormValidationCopy = {
  and: string;
  idle: string;
  invalidEmail: string;
  missingPrefix: string;
  missingSuffix: string;
  readyToSend: string;
  sendFailed: string;
  sent: string;
};

type ContactPageFormCopy = {
  title: string;
  description: string;
  fields: ContactPageFormFieldsCopy;
  placeholders: ContactPageFormPlaceholdersCopy;
  validation: ContactPageFormValidationCopy;
  send: string;
  sending: string;
  privacy: string;
  mailSubject: string;
};

type ContactPageFaqItem = {
  question: string;
  answer: string;
};

type ContactPageFaqCopy = {
  title: string;
  items: ContactPageFaqItem[];
};

type ContactPageCopy = {
  hero: ContactPageHeroCopy;
  cards: ContactPageCardsCopy;
  form: ContactPageFormCopy;
  faq: ContactPageFaqCopy;
};

export type {
  ContactInfoCardCopy,
  ContactPageCardsCopy,
  ContactPageCopy,
  ContactPageFaqCopy,
  ContactPageFaqItem,
  ContactPageFormCopy,
  ContactPageFormFieldsCopy,
  ContactPageFormPlaceholdersCopy,
  ContactPageFormValidationCopy,
  ContactPageHeroCopy,
};
