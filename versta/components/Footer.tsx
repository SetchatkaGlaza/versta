import Link from 'next/link'
import { getDict, PHONE, PHONE_HREF, type Lang } from '@/lib/i18n'
import type { Village } from '@/lib/data'
import { Logo } from './Icon'

export function Footer({ lang, villages }: { lang: Lang; villages: Village[] }) {
  const t = getDict(lang)
  const y = new Date().getFullYear()
  return (
    <footer className="footer" id="contacts">
      <div className="wrap">
        <div className="footer__grid">
          <div>
            <Link href={`/${lang}`} className="logo">
              <Logo />
              {lang === 'ru' ? 'Верста' : 'Versta'}
            </Link>
            <p>{t.footer.about}</p>
          </div>
          <div>
            <h2>{t.nav.villages}</h2>
            <ul>
              {villages.map((v) => (
                <li key={v.slug}>
                  <Link href={`/${lang}/villages/${v.slug}`}>{v.name[lang]}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2>{t.nav.menu}</h2>
            <ul>
              <li>
                <Link href={`/${lang}/plots`}>{t.nav.plots}</Link>
              </li>
              <li>
                <Link href={`/${lang}/houses`}>{t.nav.houses}</Link>
              </li>
              <li>
                <Link href={`/${lang}/mortgage`}>{t.nav.mortgage}</Link>
              </li>
              <li>
                <Link href={`/${lang}/villages/kubenskiy-bereg#tour`}>{t.village.tourTitle}</Link>
              </li>
            </ul>
          </div>
          <div>
            <h2>{t.footer.office}</h2>
            <ul>
              <li>
                <a className="footer__tel" href={PHONE_HREF}>
                  {PHONE}
                </a>
              </li>
              <li>{t.footer.address}</li>
              <li>{t.footer.hours}</li>
              <li>
                <a href="mailto:sales@versta.example">sales@versta.example</a>
              </li>
            </ul>
          </div>
        </div>
        <div className="footer__bottom">
          <span>
            © {y} {t.footer.rights}. {t.footer.demo}
          </span>
          <a href="/admin" rel="nofollow">
            {t.footer.admin}
          </a>
        </div>
      </div>
    </footer>
  )
}
