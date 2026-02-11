import 'virtual:windi.css';
import React, { useEffect, useRef } from 'react';
import { ErrorBoundary, FallbackProps } from 'react-error-boundary';
import dayjs from 'dayjs';
import advancedFormat from 'dayjs/plugin/advancedFormat';
import TaskInput, { ITaskInputRef } from './components/TaskInput';
import TaskSection, { GroupBy } from './components/TaskSection';
import TaskFilter from './components/TaskFilter';
import { logseq as plugin } from '../package.json';
import { useRecoilState, useRecoilValue } from 'recoil';
import { visibleState } from './state/visible';
import { userConfigsState } from './state/user-configs';
import { themeStyleState } from './state/theme';
import getTodayTaskQuery from './querys/today';
import getScheduledTaskQuery from './querys/scheduled';
import getAnytimeTaskQuery from './querys/anytime';
import { settingsState } from './state/settings';
import * as api from './api';
import getNextNDaysTaskQuery from './querys/next-n-days';
import { fixPreferredDateFormat } from './utils';
import './style.css';
import { markerState, priorityState } from './state/filter';
import { TaskMarker, TaskPriority } from './models/TaskEntity'
import { useRefreshAll } from './hooks/useRefreshAll';
import { useHotKey } from './hooks/useHotKey';

dayjs.extend(advancedFormat);

function ErrorFallback({ error }: FallbackProps) {
  return (
    <div role="alert" className="text-red-500">
      <p className="font-semibold">Todo list failed to render.</p>
      <p className="text-sm">Can you re-index your graph and try again?</p>
      <p className="text-sm">[Error]: {error.message}</p>
    </div>
  );
}

function App() {
  const innerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<ITaskInputRef>(null);
  const visible = useRecoilValue(visibleState);
  const [userConfigs, setUserConfigs] = useRecoilState(userConfigsState);
  const themeStyle = useRecoilValue(themeStyleState);
  const settings = useRecoilValue(settingsState);
  const marker = useRecoilValue(markerState);
  const priority = useRecoilValue(priorityState);
  const refreshAll = useRefreshAll();

  useHotKey(settings.hotkey);

  useEffect(() => {
    if (visible) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 0);
      refreshAll();
    }

    window.logseq.App.getUserConfigs().then(setUserConfigs);
  }, [visible, refreshAll, setUserConfigs]);

  const handleClickOutside = (e: React.MouseEvent) => {
    if (!innerRef.current?.contains(e.target as unknown as Node)) {
      window.logseq.hideMainUI();
    }
  };

  const createNewTask = async (content: string) => {
    const { preferredDateFormat, preferredTodo} = userConfigs!;
    const { whereToPlaceNewTask } = settings;
    const date = dayjs().format(fixPreferredDateFormat(preferredDateFormat!));
    await api.createNewTask(date, content, {
      marker: marker.value || preferredTodo as TaskMarker,
      priority: priority.value as TaskPriority,
      whereToPlaceNewTask,
    });
    refreshAll();
  };

  const customMarkers = settings.customMarkers.split(',');
  const treatJournalEntriesAsScheduled = settings.treatJournalEntriesAsScheduled;

  return (
    <main
      className={`w-screen h-screen ${visible ? 'block' : 'hidden'}`}
      onClick={handleClickOutside}
    >
      <div ref={innerRef} id={plugin.id}>
        <div
          className="absolute p-4 w-90 h-120 -left-13rem bg-white shadow rounded-lg overflow-y-auto scrollbar-hide border-2 transition-all transition-200"
          style={{
            backgroundColor: themeStyle.primaryBackgroundColor,
            borderColor: themeStyle.secondaryBackgroundColor,
          }}
        >
          <ErrorBoundary FallbackComponent={ErrorFallback}>
            <TaskInput ref={inputRef} onCreateTask={createNewTask} />
            <TaskFilter />
            <div>
              <TaskSection
                title="Today"
                query={
                  getTodayTaskQuery(
                    customMarkers,
                    treatJournalEntriesAsScheduled,
                  )
                }
              />
              {settings.showNextNDaysTask && (
                <TaskSection
                  title={`Next ${settings.numberOfNextNDays} Days`}
                  query={getNextNDaysTaskQuery(settings.numberOfNextNDays, customMarkers, treatJournalEntriesAsScheduled)}
                />
              )}
              <TaskSection
                title="Scheduled"
                query={
                  settings.showNextNDaysTask
                    ? getScheduledTaskQuery(
                        treatJournalEntriesAsScheduled,
                        dayjs().add(settings.numberOfNextNDays, 'd'),
                        customMarkers,
                      )
                    : getScheduledTaskQuery(treatJournalEntriesAsScheduled, undefined, customMarkers)
                }
              />
              <TaskSection
                title="Anytime"
                query={
                  getAnytimeTaskQuery(
                    customMarkers,
                    treatJournalEntriesAsScheduled,
                  )
                }
                groupBy={GroupBy.Page}
              />
            </div>
          </ErrorBoundary>
        </div>
      </div>
    </main>
  );
}

export default App;
