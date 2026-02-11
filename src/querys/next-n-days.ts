import dayjs from 'dayjs';

export default function getNextNDaysTaskQuery(
  days: number,
  customMarkers: string[] = [],
  treatJournalEntriesAsScheduled = true,
) {
  const start = dayjs().format('YYYYMMDD');
  const next = dayjs().add(days, 'd').format('YYYYMMDD');
  const markers = customMarkers.map((m) => '"' + m + '"').join(' ');

  const journalMarkerFilter = customMarkers.length > 0
    ? `(or
      [(contains? #{"NOW" "LATER" "TODO" "DOING"} ?marker)]
      [(contains? #{${markers}} ?marker)])`
    : `[(contains? #{"NOW" "LATER" "TODO" "DOING"} ?marker)]`;

  const journalEntryCond = treatJournalEntriesAsScheduled ? `
   (and
    ${journalMarkerFilter}
    [?p :block/journal? true]
    [?p :block/journal-day ?d]
    (not [?b :block/scheduled])
    (not [?b :block/deadline])
    [(> ?d ${start})]
    [(<= ?d ${next})])
  ` : '';

  const customMarkerScheduledCond = customMarkers.length > 0 ? `
   (and
    [(contains? #{${markers}} ?marker)]
    (or
      [?b :block/scheduled ?d]
      [?b :block/deadline ?d])
    [(> ?d ${start})]
    [(<= ?d ${next})])
  ` : '';

  const query = `
    [:find (pull ?b [*])
     :where
     [?b :block/marker ?marker]
     [?b :block/page ?p]
     (or
       (and
        [(contains? #{"NOW" "LATER" "TODO" "DOING"} ?marker)]
        (or
          [?b :block/scheduled ?d]
          [?b :block/deadline ?d])
        [(> ?d ${start})]
        [(<= ?d ${next})])
       ${journalEntryCond}
       ${customMarkerScheduledCond})]
  `;
  return query;
}
