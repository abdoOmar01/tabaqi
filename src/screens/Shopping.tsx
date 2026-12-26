import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '../context.ts'
import { food } from '../data/index.ts'
import { shoppingList } from '../domain/shopping.ts'
import { toBuy } from '../ui/format.ts'

export function Shopping() {
  const { t } = useTranslation()
  const { data, update } = useApp()
  const list = useMemo(() => shoppingList(data.plan!), [data.plan])
  const left = list.flatMap((s) => s.items).filter((i) => !data.ticked.includes(i.food)).length
  return (
    <main>
      <header className="page-head">
        <h1>{t('shopping.title')}</h1>
        <span className="muted" aria-live="polite">{left ? t('shopping.left', { count: left }) : t('shopping.done')}</span>
      </header>
      <p className="muted">{t('shopping.intro')}</p>
      <div className="shopping">
        {list.map(({ group, items }) => (
          <section key={group} className="card">
            <h2>{t(`shopping.groups.${group}`)}</h2>
            <ul>
              {items.map((i) => (
                <li key={i.food}>
                  <label>
                    <input
                      type="checkbox"
                      checked={data.ticked.includes(i.food)}
                      onChange={(e) => update({ ticked: e.target.checked ? [...data.ticked, i.food] : data.ticked.filter((x) => x !== i.food) })}
                    />
                    <span>{food(i.food).name[data.lang]}</span>
                    <b>{toBuy(t, i.food, i.g)}</b>
                  </label>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  )
}
