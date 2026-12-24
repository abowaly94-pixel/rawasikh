import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";

/**
 * Routes that must never be indexed by search engines. robots.txt already
 * disallows crawling them, but a disallowed page can still be indexed from
 * links; an explicit noindex meta keeps private/transactional screens out of
 * search results even when a crawler reaches the SPA shell.
 */
const NOINDEX_PREFIXES = [
  "/dashboard",
  "/school",
  "/auth",
  "/reset-password",
  "/backup",
  "/cart",
  "/checkout",
  "/payment/",
  "/certificate/",
  "/quiz/",
  "/assessment-invite/",
];

const isPrivatePath = (pathname: string) =>
  NOINDEX_PREFIXES.some((prefix) =>
    prefix.endsWith("/")
      ? pathname.startsWith(prefix)
      : pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

const RouteRobots = () => {
  const { pathname } = useLocation();
  if (!isPrivatePath(pathname)) return null;

  return (
    <Helmet>
      <meta name="robots" content="noindex, nofollow" />
    </Helmet>
  );
};

export default RouteRobots;
