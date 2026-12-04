import { handleInterest, type InterestEnv } from "../../src/interest/handler";

export const onRequestPost: PagesFunction<InterestEnv> = ({ request, env }) => handleInterest(request, env);
