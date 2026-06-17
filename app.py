import os
import re
import xml.etree.ElementTree as ET
from flask import Flask, jsonify, render_template, request
import requests

app = Flask(__name__)

# Cache for release notes to avoid constant hitting of the feed
FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def parse_html_content(html_text):
    """
    Splits the feed HTML content by <h3> headers to extract structured items.
    Example: <h3>Feature</h3> <p>text</p> -> [{'type': 'Feature', 'content': '<p>text</p>'}]
    """
    if not html_text:
        return []
    
    # Clean up standard CDATA wrapper formatting if any
    html_text = html_text.strip()
    
    parts = re.split(r'<h3>(.*?)</h3>', html_text)
    items = []
    
    if len(parts) > 1:
        # parts[0] is content before first <h3>
        # parts[1] is first header (e.g. Feature), parts[2] is its HTML body
        for i in range(1, len(parts), 2):
            item_type = parts[i].strip()
            item_content = parts[i+1].strip() if i+1 < len(parts) else ""
            # Clean up trailing/leading whitespace or empty paragraphs
            items.append({
                "type": item_type,
                "content": item_content
            })
    else:
        # Fallback if no <h3> tags found
        items.append({
            "type": "Update",
            "content": html_text
        })
    return items

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    try:
        response = requests.get(FEED_URL, timeout=10)
        if response.status_code != 200:
            return jsonify({"error": f"Failed to fetch release notes: HTTP {response.status_code}"}), 500
        
        # Parse XML
        xml_data = response.text
        root = ET.fromstring(xml_data)
        
        # The XML uses the Atom namespace
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        
        entries = []
        for entry in root.findall('atom:entry', ns):
            title_elem = entry.find('atom:title', ns)
            id_elem = entry.find('atom:id', ns)
            updated_elem = entry.find('atom:updated', ns)
            link_elem = entry.find('atom:link', ns)
            content_elem = entry.find('atom:content', ns)
            
            title = title_elem.text if title_elem is not None else "Unknown Date"
            entry_id = id_elem.text if id_elem is not None else ""
            updated = updated_elem.text if updated_elem is not None else ""
            
            # Link check (Atom link usually has href)
            link = ""
            if link_elem is not None:
                link = link_elem.attrib.get('href', '')
                
            content_html = content_elem.text if content_elem is not None else ""
            structured_items = parse_html_content(content_html)
            
            entries.append({
                "title": title,
                "id": entry_id,
                "updated": updated,
                "link": link,
                "items": structured_items,
                "raw_content": content_html
            })
            
        return jsonify({"entries": entries})
        
    except Exception as e:
        return jsonify({"error": f"Error parsing release notes: {str(e)}"}), 500

@app.route('/api/quiz')
def get_quiz():
    subject = request.args.get('subject', 'Mathematics')
    
    # High-quality 12th-grade questions
    quiz_database = {
        "Mathematics": [
            {
                "id": 1,
                "topic": "Matrices & Determinants",
                "question": "If A is a square matrix of order 3, and |A| = 5, then what is the value of |adj A|?",
                "options": ["5", "15", "25", "125"],
                "answer": "25",
                "explanation": "For a square matrix A of order n, the determinant of its adjoint is given by |adj A| = |A|^(n-1). Since n = 3 and |A| = 5, we get |adj A| = 5^(3-1) = 5^2 = 25."
            },
            {
                "id": 2,
                "topic": "Calculus",
                "question": "What is the derivative of x^x with respect to x?",
                "options": ["x * x^(x-1)", "x^x * ln(x)", "x^x * (1 + ln(x))", "x^x * (1 - ln(x))"],
                "answer": "x^x * (1 + ln(x))",
                "explanation": "Let y = x^x. Taking natural logarithm on both sides: ln(y) = x * ln(x). Differentiating with respect to x gives (1/y) * dy/dx = ln(x) + x * (1/x) = 1 + ln(x). Therefore, dy/dx = y * (1 + ln(x)) = x^x * (1 + ln(x))."
            },
            {
                "id": 3,
                "topic": "Probability",
                "question": "Two cards are drawn successively with replacement from a well-shuffled pack of 52 cards. Find the probability of getting two aces.",
                "options": ["1/169", "1/221", "2/13", "1/26"],
                "answer": "1/169",
                "explanation": "The probability of drawing an ace in the first draw is 4/52 = 1/13. Since it is drawn with replacement, the probability of drawing an ace in the second draw is also 4/52 = 1/13. The joint probability is (1/13) * (1/13) = 1/169."
            },
            {
                "id": 4,
                "topic": "Calculus",
                "question": "Evaluate the integral: ∫ (sin x / (sin x + cos x)) dx from 0 to π/2.",
                "options": ["π/2", "π/4", "π/8", "0"],
                "answer": "π/4",
                "explanation": "Let I = ∫(0 to π/2) [sin x / (sin x + cos x)] dx. Using the property ∫(a to b) f(x) dx = ∫(a to b) f(a+b-x) dx, we get I = ∫(0 to π/2) [cos x / (cos x + sin x)] dx. Adding the two equations: 2I = ∫(0 to π/2) 1 dx = [x] from 0 to π/2 = π/2. Thus, I = π/4."
            }
        ],
        "Physics": [
            {
                "id": 1,
                "topic": "Electrostatics",
                "question": "What is the electric potential at a point on the equatorial line of an electric dipole?",
                "options": ["k * p / r^2", "k * p / r", "Zero", "Infinity"],
                "answer": "Zero",
                "explanation": "At any point on the equatorial line, the distance from both the positive and negative charges of the dipole is equal. Since potential is a scalar quantity, the positive potential from +q and negative potential from -q cancel each other out, resulting in a net potential of zero."
            },
            {
                "id": 2,
                "topic": "Optics",
                "question": "In Young's double-slit experiment, if the distance between the slits is halved and the distance between the slit and the screen is doubled, what happens to the fringe width?",
                "options": ["Remains unchanged", "Doubled", "Halved", "Quadrupled"],
                "answer": "Quadrupled",
                "explanation": "Fringe width β is given by β = λD/d, where D is the distance to the screen and d is the distance between slits. If D becomes 2D and d becomes d/2, the new fringe width β' = λ(2D)/(d/2) = 4 * (λD/d) = 4β. So the fringe width is quadrupled."
            },
            {
                "id": 3,
                "topic": "Semiconductor Devices",
                "question": "A p-type semiconductor is obtained by doping silicon with which type of impurity?",
                "options": ["Trivalent", "Pentavalent", "Bivalent", "Tetravalent"],
                "answer": "Trivalent",
                "explanation": "Doping a tetravalent semiconductor like silicon with a trivalent impurity (e.g., Boron, Aluminium, Indium) creates holes in the lattice structure because there are only three valence electrons to bond with four neighboring silicon atoms. This produces a p-type semiconductor."
            },
            {
                "id": 4,
                "topic": "Electromagnetic Induction",
                "question": "Lenz's law is a consequence of the law of conservation of which quantity?",
                "options": ["Charge", "Mass", "Energy", "Momentum"],
                "answer": "Energy",
                "explanation": "Lenz's law states that the direction of induced current always opposes the change in magnetic flux that produces it. This opposition requires mechanical work to be done to change the flux, which is then converted into electrical energy. Thus, it is directly based on the law of conservation of energy."
            }
        ],
        "Chemistry": [
            {
                "id": 1,
                "topic": "Solutions",
                "question": "Which of the following colligative properties is most suitable for determining the molecular mass of proteins and polymers?",
                "options": ["Relative lowering of vapor pressure", "Osmotic pressure", "Elevation of boiling point", "Depression of freezing point"],
                "answer": "Osmotic pressure",
                "explanation": "Osmotic pressure is measured at room temperature, and its magnitude is relatively large even for highly dilute solutions. Since proteins and biomolecules are unstable at high temperatures and have low solubility, osmotic pressure is the preferred colligative property for determining their molar mass."
            },
            {
                "id": 2,
                "topic": "Chemical Kinetics",
                "question": "For a first-order reaction, how does the half-life period (t_1/2) depend on the initial concentration [A]_0 of the reactant?",
                "options": ["Directly proportional to [A]_0", "Inversely proportional to [A]_0", "Independent of [A]_0", "Proportional to [A]_0^2"],
                "answer": "Independent of [A]_0",
                "explanation": "The half-life of a first-order reaction is given by t_1/2 = 0.693 / k, where k is the rate constant. There is no concentration term in this equation, meaning the half-life is completely independent of the initial concentration of the reactant."
            },
            {
                "id": 3,
                "topic": "Organic Chemistry",
                "question": "Which of the following undergoes SN1 reaction most rapidly?",
                "options": ["Methyl chloride", "Ethyl chloride", "Isopropyl chloride", "tert-Butyl chloride"],
                "answer": "tert-Butyl chloride",
                "explanation": "SN1 reactions proceed via a carbocation intermediate. The stability of carbocations follows the order: tertiary (3°) > secondary (2°) > primary (1°) > methyl. tert-Butyl chloride forms a highly stable tertiary carbocation, making it react the fastest in SN1 mechanism."
            }
        ],
        "Computer Science": [
            {
                "id": 1,
                "topic": "Python Programming",
                "question": "Which of the following functions is used to write a list of strings to a file in Python?",
                "options": ["write()", "writelines()", "writeall()", "dump()"],
                "answer": "writelines()",
                "explanation": "In Python, the `writelines()` method writes a sequence of strings (like a list, tuple, etc.) to a file. It does not automatically add line endings, so you must include them in the strings if desired."
            },
            {
                "id": 2,
                "topic": "Database Management",
                "question": "Which SQL constraint prevents duplicate values in a column but allows a single NULL value?",
                "options": ["PRIMARY KEY", "UNIQUE", "NOT NULL", "CHECK"],
                "answer": "UNIQUE",
                "explanation": "The UNIQUE constraint ensures that all values in a column are distinct. Unlike the PRIMARY KEY constraint, which forbids NULL values entirely, a UNIQUE constraint allows NULL values (in standard SQL, multiple NULLs are allowed, but in some databases, only one NULL is allowed; it fits the definition of allowing NULL while enforcing uniqueness of actual values)."
            },
            {
                "id": 3,
                "topic": "Computer Networks",
                "question": "Which layer of the OSI model is responsible for routing packets across different networks?",
                "options": ["Data Link Layer", "Transport Layer", "Network Layer", "Physical Layer"],
                "answer": "Network Layer",
                "explanation": "The Network Layer (Layer 3) is responsible for routing packets from source to destination across multiple networks. It handles logical addressing (IP addresses) and path determination."
            }
        ]
    }
    
    questions = quiz_database.get(subject, [])
    return jsonify({"questions": questions})

if __name__ == '__main__':
    app.run(debug=False, port=5000)
