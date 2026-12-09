// QR content types: drives the form in the generator page.
import type { QrType } from '../lib/payload';

export interface Bi {
  id: string;
  en: string;
}

export interface Field {
  name: string;
  label: Bi;
  kind: 'text' | 'url' | 'email' | 'tel' | 'password' | 'textarea' | 'select' | 'checkbox' | 'datetime-local';
  ph?: Bi | string;
  options?: { value: string; label: Bi }[];
  value?: string;
  /** Render two fields side by side. */
  half?: boolean;
  autocomplete?: string;
  inputmode?: string;
  hint?: Bi;
}

export interface TypeDef {
  key: QrType;
  label: Bi;
  /** One-line description shown above the form. */
  desc: Bi;
  /** SVG path(s) for a 24×24 stroke icon. */
  icon: string;
  fields: Field[];
}

export const TYPES: TypeDef[] = [
  {
    key: 'url',
    label: { id: 'Tautan', en: 'Link' },
    desc: { id: 'Buka situs web, profil sosial, atau halaman apa pun.', en: 'Open a website, social profile or any page.' },
    icon: 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71',
    fields: [
      { name: 'url', label: { id: 'Alamat web', en: 'Web address' }, kind: 'url', ph: 'example.com/halaman', autocomplete: 'off', inputmode: 'url', hint: { id: 'https:// ditambahkan otomatis.', en: 'https:// is added automatically.' } },
    ],
  },
  {
    key: 'text',
    label: { id: 'Teks', en: 'Text' },
    desc: { id: 'Teks bebas: catatan, kode, kupon, atau pesan.', en: 'Free text: notes, codes, coupons or messages.' },
    icon: 'M4 7V4h16v3M9 20h6M12 4v16',
    fields: [{ name: 'text', label: { id: 'Isi teks', en: 'Text content' }, kind: 'textarea', ph: { id: 'Tulis apa saja…', en: 'Type anything…' } }],
  },
  {
    key: 'email',
    label: { id: 'Email', en: 'Email' },
    desc: { id: 'Buka draf email dengan penerima, subjek, dan isi terisi.', en: 'Open a draft with recipient, subject and body filled in.' },
    icon: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 6l-10 7L2 6',
    fields: [
      { name: 'to', label: { id: 'Alamat email', en: 'Email address' }, kind: 'email', inputmode: 'email', autocomplete: 'off' },
      { name: 'subject', label: { id: 'Subjek (opsional)', en: 'Subject (optional)' }, kind: 'text', autocomplete: 'off' },
      { name: 'body', label: { id: 'Isi pesan (opsional)', en: 'Message (optional)' }, kind: 'textarea' },
    ],
  },
  {
    key: 'event',
    label: { id: 'Acara', en: 'Event' },
    desc: { id: 'Tambahkan acara ke kalender ponsel dengan sekali pindai.', en: 'Add an event to the phone calendar with one scan.' },
    icon: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
    fields: [
      { name: 'title', label: { id: 'Nama acara', en: 'Event name' }, kind: 'text', autocomplete: 'off' },
      { name: 'start', label: { id: 'Mulai', en: 'Starts' }, kind: 'datetime-local', half: true },
      { name: 'end', label: { id: 'Selesai (opsional)', en: 'Ends (optional)' }, kind: 'datetime-local', half: true, hint: { id: 'Kosong = satu jam setelah mulai.', en: 'Empty = one hour after the start.' } },
      { name: 'location', label: { id: 'Tempat (opsional)', en: 'Place (optional)' }, kind: 'text', autocomplete: 'off' },
      { name: 'notes', label: { id: 'Catatan (opsional)', en: 'Notes (optional)' }, kind: 'textarea' },
    ],
  },
  {
    key: 'instagram',
    label: { id: 'Instagram', en: 'Instagram' },
    desc: { id: 'Buka profil Instagram dari nama pengguna.', en: 'Open an Instagram profile from a username.' },
    icon: 'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zM16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37zM17.5 6.5h.01',
    fields: [
      { name: 'user', label: { id: 'Nama pengguna', en: 'Username' }, kind: 'text', ph: '@username', autocomplete: 'off', hint: { id: 'Boleh juga tempel tautan profil.', en: 'You can also paste the profile link.' } },
    ],
  },
  {
    key: 'linkedin',
    label: { id: 'LinkedIn', en: 'LinkedIn' },
    desc: { id: 'Buka profil atau halaman perusahaan LinkedIn.', en: 'Open a LinkedIn profile or company page.' },
    icon: 'M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2zM4 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
    fields: [
      { name: 'page', label: { id: 'Jenis', en: 'Type' }, kind: 'select', value: 'in', options: [
        { value: 'in', label: { id: 'Profil pribadi', en: 'Personal profile' } },
        { value: 'company', label: { id: 'Halaman perusahaan', en: 'Company page' } },
      ] },
      { name: 'user', label: { id: 'Nama profil', en: 'Profile name' }, kind: 'text', ph: 'fentonmartin', autocomplete: 'off', hint: { id: 'Bagian akhir tautan profil, atau tempel tautannya.', en: 'The last part of the profile link, or paste the link.' } },
    ],
  },
  {
    key: 'geo',
    label: { id: 'Lokasi', en: 'Location' },
    desc: { id: 'Buka titik koordinat di aplikasi peta.', en: 'Open a coordinate in the maps app.' },
    icon: 'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0zM12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    fields: [
      { name: 'lat', label: { id: 'Lintang (latitude)', en: 'Latitude' }, kind: 'text', half: true, inputmode: 'decimal', ph: '-6.2088', autocomplete: 'off' },
      { name: 'lng', label: { id: 'Bujur (longitude)', en: 'Longitude' }, kind: 'text', half: true, inputmode: 'decimal', ph: '106.8456', autocomplete: 'off' },
    ],
  },
  {
    key: 'phone',
    label: { id: 'Telepon', en: 'Phone' },
    desc: { id: 'Memanggil nomor telepon dengan sekali pindai.', en: 'Dial a phone number with one scan.' },
    icon: 'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z',
    fields: [{ name: 'number', label: { id: 'Nomor telepon', en: 'Phone number' }, kind: 'tel', inputmode: 'tel', ph: '+62 812 3456 7890', autocomplete: 'off' }],
  },
  {
    key: 'sms',
    label: { id: 'SMS', en: 'SMS' },
    desc: { id: 'Buka pesan SMS dengan nomor dan teks terisi.', en: 'Open an SMS with number and text filled in.' },
    icon: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
    fields: [
      { name: 'number', label: { id: 'Nomor tujuan', en: 'Recipient number' }, kind: 'tel', inputmode: 'tel', ph: '+62 812 3456 7890', autocomplete: 'off' },
      { name: 'message', label: { id: 'Pesan (opsional)', en: 'Message (optional)' }, kind: 'textarea' },
    ],
  },
  {
    key: 'vcard',
    label: { id: 'vCard', en: 'vCard' },
    desc: { id: 'Simpan vCard langsung ke ponsel.', en: 'Save a vCard straight to the phone.' },
    icon: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
    fields: [
      { name: 'first', label: { id: 'Nama depan', en: 'First name' }, kind: 'text', half: true, autocomplete: 'off' },
      { name: 'last', label: { id: 'Nama belakang', en: 'Last name' }, kind: 'text', half: true, autocomplete: 'off' },
      { name: 'org', label: { id: 'Perusahaan', en: 'Company' }, kind: 'text', half: true, autocomplete: 'off' },
      { name: 'title', label: { id: 'Jabatan', en: 'Job title' }, kind: 'text', half: true, autocomplete: 'off' },
      { name: 'phone', label: { id: 'Telepon', en: 'Phone' }, kind: 'tel', half: true, inputmode: 'tel', autocomplete: 'off' },
      { name: 'email', label: { id: 'Email', en: 'Email' }, kind: 'email', half: true, inputmode: 'email', autocomplete: 'off' },
      { name: 'url', label: { id: 'Situs web', en: 'Website' }, kind: 'url', autocomplete: 'off', inputmode: 'url' },
      { name: 'address', label: { id: 'Alamat', en: 'Address' }, kind: 'text', autocomplete: 'off' },
      { name: 'note', label: { id: 'Catatan', en: 'Note' }, kind: 'text', autocomplete: 'off' },
    ],
  },
  {
    key: 'whatsapp',
    label: { id: 'WhatsApp', en: 'WhatsApp' },
    desc: { id: 'Buka chat WhatsApp dengan pesan awal. Nomor 08… otomatis jadi +62.', en: 'Open a WhatsApp chat with a first message. 08… numbers become +62 automatically.' },
    icon: 'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z',
    fields: [
      { name: 'cc', label: { id: 'Kode negara', en: 'Country code' }, kind: 'text', half: true, value: '62', inputmode: 'numeric', autocomplete: 'off' },
      { name: 'number', label: { id: 'Nomor WhatsApp', en: 'WhatsApp number' }, kind: 'tel', half: true, inputmode: 'tel', ph: '0812 3456 7890', autocomplete: 'off' },
      { name: 'message', label: { id: 'Pesan awal (opsional)', en: 'First message (optional)' }, kind: 'textarea' },
    ],
  },
  {
    key: 'wifi',
    label: { id: 'Wi-Fi', en: 'Wi-Fi' },
    desc: { id: 'Tamu cukup memindai untuk tersambung, tanpa mengetik sandi.', en: 'Guests scan to join, no password typing.' },
    icon: 'M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01',
    fields: [
      { name: 'ssid', label: { id: 'Nama jaringan (SSID)', en: 'Network name (SSID)' }, kind: 'text', autocomplete: 'off' },
      { name: 'security', label: { id: 'Keamanan', en: 'Security' }, kind: 'select', half: true, value: 'WPA', options: [
        { value: 'WPA', label: { id: 'WPA/WPA2/WPA3', en: 'WPA/WPA2/WPA3' } },
        { value: 'WEP', label: { id: 'WEP', en: 'WEP' } },
        { value: 'nopass', label: { id: 'Tanpa sandi', en: 'No password' } },
      ] },
      { name: 'password', label: { id: 'Sandi', en: 'Password' }, kind: 'password', half: true, autocomplete: 'off' },
      { name: 'hidden', label: { id: 'Jaringan tersembunyi', en: 'Hidden network' }, kind: 'checkbox' },
    ],
  },
];
