// The report on a batch of runs, in plain tables.
import {
  fewRuns,
  fightText,
  haulText,
  margin,
  percent,
  splitText,
  type Summary,
} from './report.ts'

const titles = {
  resource: 'Resources',
  piece: 'Boss pieces',
  artifact: 'Artifacts',
}
export function ReportView({ s }: { s: Summary }) {
  return (
    <div className="report">
      <h3 className="headline">
        Won {percent(s.won, s.runs)} of {s.runs} runs
      </h3>
      <p>
        Give or take {margin(s.won, s.runs)} points by luck.
        {s.runs < s.asked && ` Stopped early, ${s.asked} were asked for.`}
        {!!s.stuck && ` ${s.stuck} runs never finished and count as not won.`}
      </p>
      <p>
        Play habit: {s.habit}. Skirmishes: {s.party}. Giant: {s.giant}.
      </p>
      <p>Items off: {s.off.join(', ') || 'none'}.</p>
      <p>Changed numbers: {s.changed.join('; ') || 'none'}.</p>
      <h3>Fights</h3>
      <table>
        <thead>
          <tr>
            <th>Fight</th>
            <th>Reached</th>
            <th>Lost</th>
            <th>Rounds</th>
            <th>Health left</th>
          </tr>
        </thead>
        <tbody>
          {s.stops.map((x) => (
            <tr key={x.name}>
              <th>{x.name}</th>
              <td>{x.reached}</td>
              <td>{x.lost}</td>
              <td>{x.rounds.toFixed(1)}</td>
              <td>{x.health === null ? '-' : Math.round(x.health * 100) + '%'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {s.layout && <p>Fight order: {s.layout}.</p>}
      {s.fights?.map((f, i) => (
        <details key={i} open={s.fights!.length === 1}>
          <summary>
            {f.name}
            {!!f.flags.length && <b className="mark"> · {f.flags.length} to look at</b>}
          </summary>
          {fightText(f).map((line, n) => (
            <p key={n} className={line.startsWith('Look at') ? 'changed' : ''}>
              {line}
            </p>
          ))}
        </details>
      ))}
      {!!s.traits?.length && (
        <>
          <h3>Creature traits</h3>
          <p>
            Turn on "Leave each trait off in half the runs" to fill in "without".
            The total is damage, health, rounds or resources, whichever the trait
            deals in.
          </p>
          {s.traits.map((x) => (
            <div key={x.name} className="entry">
              <b>{x.name}</b>
              <span>{x.text}</span>
              <span>
                Met in {x.met} runs · did something in {x.worked} ({x.times} times,
                total {x.sum})
              </span>
              <span>
                With {splitText(x.with)} · without {splitText(x.without)}
              </span>
            </div>
          ))}
        </>
      )}
      {s.haul && (
        <>
          <h3>Loot and slots</h3>
          {haulText(s.haul, s.runs).map((line) => (
            <p key={line}>{line}</p>
          ))}
        </>
      )}
      <h3>Large combos</h3>
      <p>
        A large combo is one strike changed by {s.limits.items} or more items,
        or dealing {s.limits.times}x its usual damage or more.
      </p>
      <p>
        <b>
          {s.combos.runs} of {s.runs} runs
        </b>{' '}
        had one, {s.combos.strikes} in all.{' '}
        <b>
          {s.combos.runawayRuns} runs
        </b>{' '}
        had a runaway strike of {s.limits.runaway}x or more.
      </p>
      <p>
        Items in them:{' '}
        {s.combos.makers.map(([n, c]) => `${n} ${c}`).join(', ') || 'none'}.
      </p>
      <p>
        Pairs:{' '}
        {s.combos.pairs.map(([n, c]) => `${n} ${c}`).join(', ') || 'none'}.
      </p>
      <h3>Biggest strikes</h3>
      <ol>
        {s.biggest.map((x, i) => (
          <li key={i}>
            <b>{x.damage} damage</b> ({x.ratio}x) by {x.hero}, {x.action}, at{' '}
            {x.stop}, run {x.seed}. {x.items.join(', ')}.
          </li>
        ))}
      </ol>
      <h3>Items</h3>
      <p>
        Offered, taken and used count runs. The last two columns are the share of
        runs won, and from how many runs. * marks fewer than {fewRuns} on one
        side, which says little.
      </p>
      <p>
        Boss pieces and artifacts: runs that took it, against runs that were
        offered it and took something else or nothing. Resources: runs that had
        it, against runs that did not, counting only runs that reached the last fight.
      </p>
      {(['resource', 'piece', 'artifact'] as const).map((category) => (
        <details key={category}>
          <summary>{titles[category]}</summary>
          {s.items
            .filter((x) => x.category === category)
            .map((x) => (
              <div key={x.id} className="entry">
                <b>
                  {x.name}
                  {(x.with.n < fewRuns || x.without.n < fewRuns) && ' *'}
                </b>
                <span>
                  {category === 'resource' ? 'Carried' : 'Offered'} {x.offered} ·
                  taken {x.taken} ·{' '}
                  {category === 'artifact' ? 'changed a strike' : 'used'} {x.used}{' '}
                  ({x.uses} times)
                </span>
                <span>
                  With {splitText(x.with)} · without {splitText(x.without)}
                </span>
              </div>
            ))}
        </details>
      ))}
      <h3>How the simulated player plays</h3>
      <p>
        It looks one round ahead, with a rough price for what creature traits
        leave behind. It takes boss pieces and artifacts at random,
        and with every slot full it gives up one at random. It tends to skip items that pay off later,
        such as Resin or Vine twine, so their numbers here say little about how
        good they are. A person plays better than this in some places and worse
        in others.
      </p>
    </div>
  )
}
