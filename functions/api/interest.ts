import { withApiMetrics, type MetricsEnv } from "../../src/analytics/metrics";
import { handleInterest, type InterestEnv } from "../../src/interest/handler";

type InterestPagesEnv = InterestEnv & MetricsEnv;

export const onRequestPost: PagesFunction<InterestPagesEnv> = ({ request, env }) =>
  withApiMetrics({ route: "/api/interest", env }, () => handleInterest(request, env));
