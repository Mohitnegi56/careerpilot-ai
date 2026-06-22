import re
from typing import Dict, Tuple

class PIIMasker:
    def __init__(self):
        # Email pattern
        self.email_pattern = re.compile(
            r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'
        )
        # Phone number pattern (handles international and local formats)
        self.phone_pattern = re.compile(
            r'\b(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b'
        )
        
    def mask(self, text: str, user_name: str = None, user_email: str = None, user_phone: str = None) -> Tuple[str, Dict[str, str]]:
        """
        Masks PII inside the text.
        Returns the masked text and a dictionary of the original mappings to unmask later if needed.
        """
        mappings = {}
        masked_text = text
        
        # 1. Mask specific user email and general emails
        emails_found = self.email_pattern.findall(masked_text)
        if user_email:
            emails_found.append(user_email)
            
        for i, email in enumerate(set(emails_found)):
            placeholder = f"[EMAIL_{i+1}]"
            mappings[placeholder] = email
            masked_text = masked_text.replace(email, placeholder)
            
        # 2. Mask specific user phone and general phones
        phones_found = self.phone_pattern.findall(masked_text)
        if user_phone:
            phones_found.append(user_phone)
            
        for i, phone in enumerate(set(phones_found)):
            placeholder = f"[PHONE_{i+1}]"
            mappings[placeholder] = phone
            # Only replace if length is > 7 to avoid replacing small numbers
            if len(phone.strip()) > 7:
                masked_text = masked_text.replace(phone, placeholder)
                
        # 3. Mask name if provided
        if user_name:
            # We look for user_name case-insensitively
            name_placeholder = "[NAME]"
            mappings[name_placeholder] = user_name
            # Escaping the name just in case of regex characters
            escaped_name = re.escape(user_name)
            masked_text = re.sub(escaped_name, name_placeholder, masked_text, flags=re.IGNORECASE)
            
            # Also check for individual parts of the name (e.g. first name, last name) if they are sufficiently long
            name_parts = user_name.split()
            for part in name_parts:
                if len(part) > 3 and part.lower() not in ["and", "the", "developer", "engineer"]:
                    part_placeholder = f"[NAME_PART_{part.upper()}]"
                    mappings[part_placeholder] = part
                    masked_text = re.sub(re.escape(part), part_placeholder, masked_text, flags=re.IGNORECASE)

        return masked_text, mappings

    def unmask(self, masked_text: str, mappings: Dict[str, str]) -> str:
        """
        Restores the original masked PII using the mapping.
        """
        unmasked_text = masked_text
        for placeholder, original in mappings.items():
            unmasked_text = unmasked_text.replace(placeholder, original)
        return unmasked_text
