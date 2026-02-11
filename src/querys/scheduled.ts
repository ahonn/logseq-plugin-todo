import dayjs, { Dayjs } from 'dayjs';

export default function getScheduledTaskQuery(
  treatJournalEntriesAsScheduled = true,
  startDate: Dayjs | Date = new Date(),
  customMarkers: string[] = [],
) {
  const start = dayjs(startDate).format('YYYYMMDD');
  const markers = customMarkers.map((m) => '"' + m + '"').join(' ');

  const journalEntryCond = treatJournalEntriesAsScheduled ? `
  (and
         [?p :block/journal? true]
         [?p :block/journal-day ?d])` : '';

  const markerFilter = customMarkers.length > 0
    ? `(or
         [(contains? #{"NOW" "LATER" "TODO" "DOING"} ?marker)]
         [(contains? #{${markers}} ?marker)])`
    : `[(contains? #{"NOW" "LATER" "TODO" "DOING"} ?marker)]`;

  const query = `
    [:find (pull ?b [*])
     :where
     [?b :block/marker ?marker]
     ${markerFilter}
     [?b :block/page ?p]
     (or
       (or
         [?b :block/scheduled ?d]
         [?b :block/deadline ?d])
       ${journalEntryCond})
     [(> ?d ${start})]]
  `;

  return query;
}
