import Link from "next/link";
import '../../css/common.css'

export default function About() {
  return (
    <div>
      <img src='/resources/HSU_map.jpg' 
      alt='School map' 
      style={{width: '50%', height: '70%', margin: 'auto'}}/>
      <p style={{textAlign:"center"}}>School map of Hang Sheng University</p>
      
    <p className="home-card">The roots of The Hang Seng University of Hong Kong (HSUHK) stretch back to 1980, when Hang Seng School of Commerce (HSSC) was established with funding from the S H Ho Foundation, the Ho Tim Charitable Foundation, Dah Chong Hong Limited, several Hang Seng Bank founding directors, and Hang Seng Bank Limited. The institution was incorporated as a limited company by guarantee and has been operating independently of any other organisations. From 1980 to 2009, HSSC was a pioneering and leading provider of post-secondary diploma programmes in business and related areas.

In response to the Chief Executive’s Policy Address in 2009 which highlighted the growing significance of quality private universities in Hong Kong, HSSC was re-structured in 2010 and became Hang Seng Management College (HSMC), a non-profit private degree-granting institution registered under the Post Secondary Colleges Ordinance (Cap. 320).

After a rigorous international accreditation process, on 30 October 2018, HSMC was granted approval by the Government of the Hong Kong Special Administrative Region to change its name from “Hang Seng Management College” to “The Hang Seng University of Hong Kong”.

HSUHK aspires to be a leading non-profit private liberal-arts-oriented university in the region, recognised for excellence in teaching, learning and research, and for its contributions to advancing our society and the world. At present, HSUHK has six Schools (Business, Communication, Decision Sciences, Humanities and Social Science, Translation and Foreign Languages, and Transdisciplinary Studies), and around 9,000 full-time undergraduate and postgraduate students, and over 230 full-time academic staff members.

HSUHK offers a wide range of bachelor’s, master’s and professional doctorate programmes. Many of these programmes are unique and the first of their kind in the region. All programmes are accredited by the Hong Kong Council for Accreditation of Academic and Vocational Qualifications, and are widely recognised around the globe.</p>
    <nav>
      <Link className="rounded bg-blue-600 px-4 py-2 text-white" style={{margin: '0 auto', display: 'block', textAlign:'center', fontWeight: 'bold'}} href="/">
        Back to Home
      </Link>
    </nav>
    </div>
  );
}
