// Domain partners shown next to the domain check. This is the only place to
// edit them: add, remove or reorder partners, or paste an affiliate link.
//
//   name       text shown on the button (text only, no logos)
//   search     the partner's own search page; {domain} becomes e.g. "nome.com.br"
//   affiliate  the affiliate deep link; {url} becomes the encoded search page.
//              Leave it empty to hide the partner until the link is approved.
//
// Buttons appear in this order. Every partner shown carries the disclosure
// line below the results (see chat.js renderDomainPanel).
window.PN_PARTNERS = {
  com: [
    {
      name: 'GoDaddy',
      search: 'https://www.godaddy.com/domainsearch/find?domainToCheck={domain}',
      affiliate: '',
    },
    {
      name: 'Namecheap',
      search: 'https://www.namecheap.com/domains/registration/results/?domain={domain}',
      affiliate: 'https://namecheap.pxf.io/perfectname?u={url}',
    },
  ],
  'com.br': [
    {
      name: 'GoDaddy',
      search: 'https://www.godaddy.com/pt-br/domainsearch/find?domainToCheck={domain}',
      affiliate: '',
    },
    {
      name: 'Hostinger',
      search: 'https://www.hostinger.com/br/registro-de-dominio?domain={domain}',
      affiliate: '',
    },
  ],
};
