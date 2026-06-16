import urllib.parse
from flask import Flask, render_template, jsonify, request
import feedparser
from bs4 import BeautifulSoup
import re
from datetime import datetime

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def clean_html_formatting(soup):
    """
    Cleans up redundant elements or formats links to target _blank.
    """
    for link in soup.find_all('a'):
        link['target'] = '_blank'
        link['rel'] = 'noopener noreferrer'
        link['class'] = link.get('class', []) + ['release-link']
    return soup

def parse_html_content(html_content, default_type="Feature"):
    """
    Parses the feed's HTML content, splitting it by <h3> tags.
    Returns a list of dictionaries, each representing an update item.
    """
    soup = BeautifulSoup(html_content, 'html.parser')
    soup = clean_html_formatting(soup)
    
    items = []
    current_type = None
    current_content_parts = []
    
    has_h3 = soup.find('h3') is not None
    
    if not has_h3:
        content_html = str(soup).strip()
        content_text = soup.get_text().strip()
        return [{
            'type': default_type,
            'content_html': content_html,
            'content_text': content_text
        }]
        
    for child in soup.contents:
        if child.name == 'h3':
            if current_type is not None:
                content_html = "".join(str(x) for x in current_content_parts).strip()
                content_text = BeautifulSoup(content_html, 'html.parser').get_text().strip()
                items.append({
                    'type': current_type,
                    'content_html': content_html,
                    'content_text': content_text
                })
            current_type = child.get_text().strip()
            current_content_parts = []
        else:
            if current_type is not None or child.name is not None:
                if current_type is not None:
                    current_content_parts.append(child)
            
    if current_type is not None:
        content_html = "".join(str(x) for x in current_content_parts).strip()
        content_text = BeautifulSoup(content_html, 'html.parser').get_text().strip()
        items.append({
            'type': current_type,
            'content_html': content_html,
            'content_text': content_text
        })
        
    return items

def format_date(date_str):
    """
    Formats the Atom update date string (e.g. 2026-06-15T00:00:00-07:00) into a nicer format.
    """
    try:
        clean_date = re.sub(r'([+-]\d{2}):(\d{2})$', r'\1\2', date_str)
        dt = datetime.strptime(clean_date[:19], "%Y-%m-%dT%H:%M:%S")
        return dt.strftime("%B %d, %Y")
    except Exception:
        return date_str

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/releases")
def get_releases():
    try:
        feed = feedparser.parse(FEED_URL)
        
        if feed.bozo:
            if len(feed.entries) == 0:
                raise Exception("Failed to parse XML feed. Bozo exception: " + str(feed.bozo_exception))
        
        releases = []
        item_counter = 0
        
        for entry in feed.entries:
            raw_title = entry.get("title", "Unknown Date")
            published = entry.get("updated") or entry.get("published") or ""
            formatted_date = format_date(published) if published else raw_title
            
            link = entry.get("link", "")
            
            html_content = ""
            if entry.get("content"):
                html_content = entry.content[0].value
            elif entry.get("summary"):
                html_content = entry.summary
                
            parsed_items = parse_html_content(html_content)
            
            enriched_items = []
            for item in parsed_items:
                item_counter += 1
                enriched_items.append({
                    'id': f"item-{item_counter}",
                    'type': item['type'],
                    'content_html': item['content_html'],
                    'content_text': item['content_text'],
                    'share_url': link
                })
                
            releases.append({
                'date': raw_title,
                'formatted_date': formatted_date,
                'link': link,
                'items': enriched_items
            })
            
        return jsonify({
            'success': True,
            'releases': releases,
            'metadata': {
                'title': feed.feed.get('title', 'BigQuery Release Notes'),
                'link': FEED_URL,
                'fetched_at': datetime.now().isoformat()
            }
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == "__main__":
    app.run(debug=True, port=5000)
