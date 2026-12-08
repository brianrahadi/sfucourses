import Head from "next/head";

interface HelmetProps {
  pageTitle?: string;
  description?: string;
}

export const Helmet: React.FC<HelmetProps> = ({
  pageTitle = "",
  description,
}) => {
  pageTitle = pageTitle.replace("/", "");
  pageTitle = pageTitle.replace("-", " ");

  const defaultTitle: string = "sfucourses";
  const title: string = `${pageTitle} - sfucourses`;
  const hasPageTitle: boolean = pageTitle.trim() !== "";

  return (
    <Head>
      <title>{hasPageTitle ? title : defaultTitle}</title>
      <meta name="viewport" content="initial-scale=1.0, width=device-width" />
      {description && <meta name="description" content={description} />}
    </Head>
  );
};

export default Helmet;
