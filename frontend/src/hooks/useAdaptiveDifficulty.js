import { useEffect, useState } from 'react';

import {
  getAdaptiveDifficulty,
} from '../services/performanceService';


export function useAdaptiveDifficulty({
  subject,
  topic,
  token,
  enabled,
  onUnauthorized,
  refreshKey = 0,
}) {

  const [result, setResult] = useState(null);

  const normalizedTopic = topic.trim();

  const canRequest = Boolean(
    enabled &&
    token &&
    subject &&
    normalizedTopic.length >= 2
  );

  const requestKey = JSON.stringify([
    subject,
    normalizedTopic,
    refreshKey,
  ]);

  useEffect(() => {

    if (!canRequest) return;

    let active = true;

    const timer = setTimeout(async () => {

      try {

        const data = await getAdaptiveDifficulty(
          subject,
          normalizedTopic,
          token
        );

        if (!active) return;

        setResult({
          key: requestKey,
          token,
          data,
          error: false,
        });

      } catch (error) {

        if (!active) return;

        if (
          error.status === 401 ||
          error.status === 403
        ) {
          onUnauthorized();
          return;
        }

        setResult({
          key: requestKey,
          token,
          data: null,
          error: true,
        });

      }

    }, 500);

    return () => {

      active = false;

      clearTimeout(timer);

    };

  }, [
    canRequest,
    subject,
    normalizedTopic,
    token,
    requestKey,
    onUnauthorized,
  ]);

  const currentResult = (
    canRequest &&
    result?.key === requestKey &&
    result?.token === token
  )
    ? result
    : null;

  return {
    recommendation: currentResult?.data || null,
    loading: canRequest && !currentResult,
    error: Boolean(currentResult?.error),
  };

}