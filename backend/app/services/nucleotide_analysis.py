import json
## Parse a FASTA file
# fasta_file = "example.fasta"
# for record in SeqIO.parse(fasta_file, "fasta"):
#     print("Sequence ID:", record.id)
#     print("Description:", record.description)
#     print("Sequence:", record.seq, "\n")
def analisis_atgc(dna):
    
    jumlah_a = 0
    jumlah_t = 0
    jumlah_g = 0
    jumlah_c = 0
    for i in dna :
        if i == "A":
            jumlah_a += 1
        elif i == "T":
            jumlah_t += 1
        elif i == "G":
            jumlah_g += 1
        elif i == "C":
            jumlah_c += 1
    output = {
        "jumlah_a": jumlah_a, 
        "jumlah_t": jumllah_t,
        "jumlah_g": jumlah_g,
        "jumlah-c": jumlah_c,
        "panjang_dna": len(dna),
    }
    return json.dumps(output)